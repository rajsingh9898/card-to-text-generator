# 🪪 ID Card to Text Generator (Next.js)

An AI-powered web application built with Next.js that extracts text from ID cards using Optical Character Recognition (OCR).

Upload an image of an ID card and instantly get extracted text displayed on the screen.

---

## 🚀 Features

- 📤 Upload ID card images (JPG / PNG / JPEG)
- 🔍 Extract text using OCR (Tesseract.js)
- ⚡ Fast and responsive UI with Next.js
- 🌐 API routes for backend processing
- 📱 Mobile-friendly design

---

## 🛠 Tech Stack

- **Next.js**
- **React**
- **TypeScript**
- **Tesseract.js**
- **Tailwind CSS**

---

## 📂 Project Structure


card-to-text-generator/
│
├── app/
│ ├── page.tsx
│ ├── api/
│ │ └── extract/route.ts
│
├── components/
├── public/
├── styles/
├── package.json
└── README.md


---

## ⚙️ Installation & Setup

### 1️⃣ Clone the Repository

git clone https://github.com/rajsingh9898/card-to-text-generator.git

cd card-to-text-generator

### 2️⃣ Install Dependencies
npm install

### 3️⃣ Run Development Server
npm run dev

Open in your browser:

http://localhost:3000
🖼 How It Works

User uploads an ID card image.

Image is sent to a Next.js API route.

Tesseract.js processes the image.

Extracted text is displayed on the UI.

## 🔮 Future Improvements

Structured data extraction (Name, DOB, ID Number)

Export results as PDF / JSON

Authentication system

Enhanced UI/UX

## 🤝 Contributing

Pull requests are welcome. For major changes, please open an issue first.

## 📜 License

This project is licensed under the MIT License.

## 👨‍💻 Author

Raj Singh

AI & ML Enthusiast

GitHub: https://github.com/rajsingh9898

⭐ If you like this project, give it a star!
