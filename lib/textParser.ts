export interface ParsedField {
    label: string;
    value: string;
    confidence?: number;
}

export interface ParsedData {
    idType: 'PAN' | 'AADHAAR' | 'DRIVER_LICENSE' | 'COLLEGE_ID' | 'UNKNOWN';
    fields: ParsedField[];
    rawText: string;
}

// Global Cleaners
const cleanText = (text: string) => {
    return text.replace(/[^a-zA-Z0-9\s\/\-\.:]/g, ' ') // Remove likely OCR garbage
        .replace(/\s+/g, ' ') // Collapse multiple spaces
        .trim();
};

const cleanValue = (val: string) => {
    if (!val) return val;
    // Remove typical OCR trailing noise: |, I<, =, :, -
    return val.replace(/[:\|\=\-\sI<]*$/, '').trim();
};

export const parseExtractedText = (text: string): ParsedData => {
    const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 2);
    const fullText = text;
    const cleanedFullText = cleanText(text).toUpperCase();

    let data: ParsedData = {
        idType: 'UNKNOWN',
        fields: [],
        rawText: text
    };

    // 1. Detect ID Type and extract specific fields
    if (cleanedFullText.includes('INCOME TAX') || cleanedFullText.includes('PERMANENT ACCOUNT NUMBER')) {
        data.idType = 'PAN';
        extractPanDetails(lines, data);
    } else if (cleanedFullText.includes('GOVERNMENT OF INDIA') || /\d{4}\s\d{4}\s\d{4}/.test(fullText)) {
        data.idType = 'AADHAAR';
        extractAadhaarDetails(lines, data);
    } else if (cleanedFullText.includes('DRIVING LICENCE') || cleanedFullText.includes('UNION OF INDIA')) {
        data.idType = 'DRIVER_LICENSE';
        // DL specific logic here if needed
    } else if (cleanedFullText.includes('COLLEGE') || cleanedFullText.includes('STUDENT') || cleanedFullText.includes('ROLL NO') || cleanedFullText.includes('ROLIE') || cleanedFullText.includes('COURSE')) {
        data.idType = 'COLLEGE_ID';
        extractCollegeIdDetails(lines, data);
    }

    // 2. Generic Dynamic Extraction (Catch-all for missing fields)
    extractDynamicFields(lines, data);

    // 3. Fallback for Name if not explicitly found
    if (!data.fields.find(f => f.label === "Name")) {
        const studentNameLine = lines.find(l => l.toUpperCase().includes("STUDENT NAME"));
        if (studentNameLine) {
            const parts = studentNameLine.split(/[:\-\.]/);
            const val = parts.length > 1 ? parts.slice(1).join(' ').trim() : null;
            if (val) data.fields.push({ label: "Name", value: cleanValue(val) });
        }
    }

    // 4. Add Document Type
    data.fields.unshift({
        label: "Document Type",
        value: data.idType === 'COLLEGE_ID' ? 'College ID Card' :
            data.idType === 'PAN' ? 'PAN Card' :
                data.idType === 'AADHAAR' ? 'Aadhaar Card' :
                    data.idType === 'DRIVER_LICENSE' ? 'Driving License' : 'Unknown Document'
    });

    return data;
};

// --- Generic Dynamic Extractor ---
const extractDynamicFields = (lines: string[], data: ParsedData) => {
    lines.forEach(line => {
        // Look for Colon Separated Values
        if (line.includes(':')) {
            const parts = line.split(':');
            if (parts.length >= 2) {
                const key = parts[0].trim();
                const val = parts.slice(1).join(':').trim();

                // Key cleanup: remove non-alphanumeric chars
                const cleanKey = key.replace(/[^a-zA-Z0-9\s]/g, '').trim();

                // Validation Heuristics
                // 1. Key Length 2-40
                // 2. Value not empty
                // 3. Key is NOT a number (prevents '581 104' as key)
                // 4. Key has mostly letters (>2 distinct)
                if (cleanKey.length > 2 && cleanKey.length < 40 && val.length > 0 && isNaN(Number(cleanKey)) && !/^\d/.test(cleanKey)) {

                    const distinctLetters = new Set(cleanKey.replace(/[^a-zA-Z]/g, '').split('')).size;

                    if (distinctLetters > 2) {
                        // Duplicate Checks

                        // 1. Exact Key Duplicate
                        const isKeyDuplicate = data.fields.some(f => f.label.toUpperCase().replace(/[^A-Z]/g, '') === cleanKey.toUpperCase().replace(/[^A-Z]/g, ''));

                        // 2. Meaningful Word Containment (e.g. "Address Village" vs "Address")
                        const isWordDuplicate = data.fields.some(f => {
                            const existingWords = f.label.toUpperCase().split(' ');
                            const newWords = cleanKey.toUpperCase().split(' ');
                            return existingWords.some(w => w.length > 3 && newWords.includes(w));
                        });

                        // 3. Value Similarity (if valuable data is already captured)
                        const simpleVal = val.replace(/[^a-zA-Z0-9]/g, '');
                        const isValueDuplicate = data.fields.some(f => {
                            const existingVal = f.value.replace(/[^a-zA-Z0-9]/g, '');
                            // If substantially long values match
                            return existingVal.length > 5 && (existingVal.includes(simpleVal) || simpleVal.includes(existingVal));
                        });

                        // 4. Noise Blacklist
                        const isNoise = ['SSR', 'BL', 'ROLIE', 'ROLLE', 'ROCA', 'ECTS'].includes(cleanKey.toUpperCase().split(' ')[0]);

                        if (!isKeyDuplicate && !isWordDuplicate && !isValueDuplicate && !isNoise) {
                            // Final cleaner for value
                            const finalVal = cleanValue(val);
                            if (finalVal.length > 1) {
                                data.fields.push({ label: cleanKey, value: finalVal });
                            }
                        }
                    }
                }
            }
        }
    });
};

// --- Specific Extractors ---

const extractPanDetails = (lines: string[], data: ParsedData) => {
    const panRegex = /[A-Z]{5}[0-9]{4}[A-Z]{1}/;
    const dobRegex = /(\d{2}[\/\-]\d{2}[\/\-]\d{4})/;

    lines.forEach(line => {
        const panMatch = line.match(panRegex);
        if (panMatch && !data.fields.find(f => f.label === 'PAN Number')) {
            data.fields.push({ label: 'PAN Number', value: panMatch[0] });
        }
        const dobMatch = line.match(dobRegex);
        if (dobMatch && !data.fields.find(f => f.label === 'Date of Birth')) {
            data.fields.push({ label: 'Date of Birth', value: dobMatch[0] });
        }
    });
    // ... Name fallback ...
    const nameLineIndex = lines.findIndex(l => l.toUpperCase().includes("NAME") && !l.toUpperCase().includes("FATHER"));
    if (nameLineIndex !== -1 && lines[nameLineIndex + 1]) {
        data.fields.push({ label: "Name", value: cleanValue(lines[nameLineIndex + 1]) });
    } else {
        const fatherIndex = lines.findIndex(l => l.toUpperCase().includes("FATHER"));
        if (fatherIndex > 0) {
            data.fields.push({ label: "Name", value: cleanValue(lines[fatherIndex - 1]) });
        }
    }
};

const extractAadhaarDetails = (lines: string[], data: ParsedData) => {
    const aadhaarRegex = /\d{4}\s\d{4}\s\d{4}/;
    const dobRegex = /(?:DOB|Year of Birth|Birth)[:\s]*(\d{2}\/\d{2}\/\d{4}|\d{4})/;
    const genderRegex = /(MALE|FEMALE|TRANSGENDER)/i;

    lines.forEach(line => {
        const uidMatch = line.match(aadhaarRegex);
        if (uidMatch && !data.fields.find(f => f.label === 'Aadhaar Number')) {
            data.fields.push({ label: 'Aadhaar Number', value: uidMatch[0] });
        }
        const dobMatch = line.match(dobRegex);
        if (dobMatch && !data.fields.find(f => f.label === 'Date of Birth')) {
            data.fields.push({ label: 'Date of Birth', value: dobMatch[1] });
        }
        const genderMatch = line.match(genderRegex);
        if (genderMatch && !data.fields.find(f => f.label === 'Gender')) {
            data.fields.push({ label: 'Gender', value: genderMatch[0] });
        }
    });
};

const extractCollegeIdDetails = (lines: string[], data: ParsedData) => {
    // Helper to find value after colon
    const extractAfterColon = (line: string) => {
        const parts = line.split(/[:\-\.]/);
        return parts.length > 1 ? parts.slice(1).join(' ').trim() : null;
    };

    lines.forEach((line, index) => {
        const upper = line.toUpperCase().replace(/[^A-Z0-9\s]/g, '');

        // Pattern 1: Roll No aka Rolie
        if (upper.includes("ROLL") || upper.includes("ROLIE") || upper.includes("REG NO")) {
            let val = extractAfterColon(line) || (lines[index + 1] ? lines[index + 1] : null);
            if (val) {
                const regSplit = val.toUpperCase().split("REG NO");
                if (regSplit.length > 1) {
                    val = regSplit[0];
                    const regNo = regSplit[1];
                    if (regNo) data.fields.push({ label: "Reg No", value: cleanValue(regNo) });
                }
                if (val) data.fields.push({ label: "Roll No", value: cleanValue(val) });
            }
        }
        // Pattern 2: Batch (Handle Merged Resident Type)
        else if (upper.includes("BATCH")) {
            let val = extractAfterColon(line);
            if (!val) {
                // Try looking for digits 20xx
                const match = line.match(/20\d{2}/);
                if (match) val = match[0];
            }

            if (val) {
                // Check if Resident Type is mashed in
                // "Batch: 2023 Resident Type: Hosteller"
                const residentSplit = val.toUpperCase().split("RESIDENT TYPE");
                if (residentSplit.length > 1) {
                    val = residentSplit[0];
                    const resType = residentSplit[1];
                    if (resType) data.fields.push({ label: "Resident Type", value: cleanValue(resType) });
                }
                // Only add Batch if it looks like a year or reasonable batch code
                if (val.length < 15) {
                    data.fields.push({ label: "Batch", value: cleanValue(val) });
                }
            }
        }
        // Pattern 3: Course / Branch
        else if (upper.includes("COURSE") || upper.includes("BRANCH")) {
            let val = extractAfterColon(line);
            if (val) {
                const branchSplit = val.toUpperCase().split("BRANCH");
                if (branchSplit.length > 1) {
                    val = branchSplit[0];
                    const branch = branchSplit[1].replace(/^[:\-\.\(]*\s*/, '').replace(/[\)]$/, '');
                    if (branch) data.fields.push({ label: "Branch", value: cleanValue(branch) });
                }
                if (upper.startsWith("BRANCH") && !upper.includes("COURSE")) {
                    data.fields.push({ label: "Branch", value: cleanValue(val) });
                } else {
                    if (val) data.fields.push({ label: "Course", value: cleanValue(val) });
                }
            }
        }
        // Pattern 4: Father's Name
        else if (upper.includes("FATHER") && upper.includes("NAME")) {
            const val = extractAfterColon(line);
            if (val) data.fields.push({ label: "Father's Name", value: cleanValue(val) });
        }
        // Pattern 5: Student Name
        else if ((upper.startsWith("NAME") || upper.includes("STUDENT NAME")) && !upper.includes("FATHER") && !upper.includes("COLLEGE") && !upper.includes("INSTITUTE")) {
            let val = extractAfterColon(line);
            if (!val) {
                val = line.replace(/^(NAME|STUDENT NAME)[:\s\-\.]*/i, '').trim();
            }
            if (val && val.length > 2) data.fields.push({ label: "Name", value: cleanValue(val) });
        }
        // Pattern 6: Contact
        else if (upper.includes("CONTACT") || upper.includes("MOBILE") || upper.includes("PH NO")) {
            const val = extractAfterColon(line);
            if (val) data.fields.push({ label: "Contact", value: cleanValue(val) });
        }
        // Pattern 7: Address
        else if (upper.includes("ADDRESS") || upper.includes("VILLAGE")) {
            let val = extractAfterColon(line);
            if (!val && upper.includes("VILLAGE")) {
                val = line.replace(/.*VILLAGE[:\s\-]*/i, 'Village: ');
            }
            if (val) data.fields.push({ label: "Address", value: cleanValue(val) });
        }
    });

    // Fallback Institute
    if (!data.fields.find(f => f.label === 'Institute')) {
        const institute = lines.find(l => {
            const u = l.toUpperCase();
            return (u.includes("COLLEGE") || u.includes("INSTITUTE") || u.includes("UNIVERSITY") || u.includes("VIDYALAYA") || u.includes("SMARAK")) && l.length > 10;
        });

        if (institute) {
            data.fields.unshift({ label: "Institute", value: cleanValue(institute) });
        } else if (lines.length > 0) {
            if (lines[0].length > 5 && !/\d/.test(lines[0]) && /^[a-zA-Z\s]+$/.test(lines[0])) {
                data.fields.unshift({ label: "Institute", value: cleanValue(lines[0]) });
            }
        }
    }
};

const extractDLDetails = (lines: string[], data: ParsedData) => { extractGenericDetails(lines, data); };
const extractGenericDetails = (lines: string[], data: ParsedData) => {/* Legacy placeholder */ };
