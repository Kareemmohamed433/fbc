const fs = require("fs");
const { PDFParse } = require("pdf-parse");

async function run() {
    const pdfPath = "portifio/DOC-20261004-WA0033. (1).pdf";
    let dataBuffer = fs.readFileSync(pdfPath);
    const parser = new PDFParse(new Uint8Array(dataBuffer));
    await parser.load();
    const info = await parser.getInfo();
    console.log("Metadata:", JSON.stringify(info, null, 2));
    const textResult = await parser.getText();
    const fullText = typeof textResult === 'string' ? textResult : (textResult.text || JSON.stringify(textResult));
    fs.writeFileSync("pdf_extracted.txt", fullText, "utf8");
    console.log("Saved extracted text. Length:", fullText.length);
    console.log("--- START SAMPLE ---");
    console.log(fullText.substring(0, 3000));
    console.log("--- END SAMPLE ---");
}

run().catch(console.error);

