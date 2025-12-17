import { App, Editor, MarkdownView, Notice, Plugin, requestUrl } from 'obsidian';
import { MathGrader } from './math_engine';

export default class BetterHW extends Plugin {

	async onload() {
		// Command 1: Paste Image from Clipboard & Convert to Math
		this.addCommand({
			id: 'paste-problem-ocr',
			name: 'Paste Problem (OCR)',
			editorCallback: async (editor: Editor, view: MarkdownView) => {
				await this.handlePasteAndOCR(editor);
			}
		});

		// Command 2: Check the math on the current line
		this.addCommand({
			id: 'check-ode',
			name: 'Check Solution',
			editorCallback: (editor: Editor) => {
				this.checkCurrentBlock(editor);
			}
		});
	}

	async handlePasteAndOCR(editor: Editor) {
        new Notice("Reading clipboard...");

        // 1. Read Clipboard
        const items = await navigator.clipboard.read();
        let blob = null;

        for (const item of items) {
            if (item.types.includes('image/png')) {
                blob = await item.getType('image/png');
                break;
            }
        }

        if (!blob) {
            new Notice("No image found in clipboard!");
            return;
        }

        // 2. Convert to Base64
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = async () => {
            const base64data = (reader.result as string).split(',')[1]; 

            new Notice("Sending to OCR brain...");

            try {
                // 3. Send to Python Server (Port 5001!)
                const response = await requestUrl({
                    url: 'http://127.0.0.1:5001/ocr',
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ image: base64data })
                });

                if (response.status !== 200) {
                    new Notice("Server Error: " + response.text);
                    return;
                }

                const data = response.json;
                const latex = data.latex;

                // 4. NEW TEMPLATE: Large Math + Free Typing Area
                const snippet = `
# Question
$$ \\Large ${latex} $$

> [!INFO] Your Solution 👇

`;
                // Insert and move cursor to the end so you can type immediately
                editor.replaceSelection(snippet);
                new Notice("Math inserted!");

            } catch (err) {
                new Notice("Connection failed. Is server.py running on Port 5001?");
                console.error(err);
            }
        };
	}

	checkCurrentBlock(editor: Editor) {
        const cursor = editor.getCursor();
        const doc = editor.getDoc();
        const userLine = doc.getLine(cursor.line);
        
        // Look upwards for the math block
        let questionLatex = "";
        // We look a bit further back now since the math is larger
        for (let i = cursor.line - 1; i >= 0; i--) {
            const line = doc.getLine(i);
            if (line.includes("$$")) {
                questionLatex = line.replace(/\$\$/g, "").replace(/\\Large/g, "").trim();
                break;
            }
        }

        if (!questionLatex) {
            new Notice("No question found above this line.");
            return;
        }

        // Grade it
        const isCorrect = MathGrader.verifyODE(questionLatex, userLine);
        
        if (isCorrect) {
            new Notice("✅ Correct!");
        } else {
            new Notice("❌ Keep trying.");
        }
    }
}
