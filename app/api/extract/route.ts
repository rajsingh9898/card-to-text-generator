import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { text, apiKey: clientApiKey } = body;

        // Securely use the environment variable, optionally allowing a client override
        const apiKey = clientApiKey || process.env.GROQ_API_KEY;

        if (!apiKey) {
            return NextResponse.json({ error: 'No API key configured' }, { status: 401 });
        }

        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'llama-3.1-8b-instant',
                messages: [
                    {
                        role: 'system',
                        content: `You are an AI that extracts information from ID Cards and documents. Return strictly a JSON object with this structure:
{
    "idType": "PAN" | "AADHAAR" | "DRIVER_LICENSE" | "COLLEGE_ID" | "UNKNOWN",
    "fields": [
        { "label": "Document Type", "value": "Aadhaar Card / PAN Card etc." },
        { "label": "Name", "value": "..." },
        { "label": "Aadhaar Number", "value": "..." } // IMPORTANT: A 12-digit number (e.g. "9048 0595 6301") is an Aadhaar Number, NOT a Phone Number!
        // ... add other relevant fields like "Date of Birth", "Address", "Gender"
    ]
}
RULES:
1. Aadhaar Numbers are 12 digits, often formatted as XXXX XXXX XXXX or XXXXXXXXXXXX. Never classify a 12-digit number as a Phone Number. Phone numbers in India are 10 digits.
2. If the document has "Government of India" or "मेरा आधार", it is an AADHAAR.
3. For addresses, combine all address lines into a single coherent string. Look for keywords like "Address", or text following it.
No markdown formatting, just the JSON.`
                    },
                    {
                        role: 'user',
                        content: `Extract from this OCR text:\n\n${text}`
                    }
                ],
                temperature: 0.1,
                response_format: { type: "json_object" }
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            return NextResponse.json({ error: 'Groq API error', details: errorData }, { status: response.status });
        }

        const jsonResponse = await response.json();
        const content = jsonResponse.choices[0].message.content;

        return NextResponse.json(JSON.parse(content));

    } catch (error) {
        console.error('Extraction API error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
