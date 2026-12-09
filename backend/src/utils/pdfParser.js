import { PDFParse } from 'pdf-parse';

/**
 * Universal PDF parser helper supporting pdf-parse v2+ (PDFParse class) and v1 callable function
 * @param {Buffer|Uint8Array} buffer 
 * @returns {Promise<{ text: string }>}
 */
export const parsePdfBuffer = async (buffer) => {
    try {
        if (typeof PDFParse === 'function') {
            const parser = new PDFParse({ data: buffer });
            const result = await parser.getText();
            if (typeof parser.destroy === 'function') {
                await parser.destroy();
            }
            return { text: result?.text || '' };
        }
        // Fallback for older callable versions
        const pdfModule = await import('pdf-parse');
        const parseFn = pdfModule.default || pdfModule;
        if (typeof parseFn === 'function') {
            const data = await parseFn(buffer);
            return { text: data?.text || '' };
        }
        throw new Error('Unable to find a valid PDF parsing function in pdf-parse');
    } catch (err) {
        throw new Error(`PDF parsing failed: ${err.message}`);
    }
};

export default parsePdfBuffer;
