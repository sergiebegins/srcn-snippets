import * as vscode from 'vscode';
import * as fs from 'fs/promises';
import * as path from 'path';


type Snippets = Record<string, string>;

class Store {
    file: string;

    constructor(context: vscode.ExtensionContext) {
        this.file = path.join(context.globalStorageUri.fsPath, 'snippets.json');
    }

    async read(): Promise<Snippets> {
        try {
            return JSON.parse(await fs.readFile(this.file, 'utf8'));
        } catch {
            return {};
        }
    }

    async save(name: string, code: string) {
        const data = await this.read();
        data[name] = code;

        await fs.mkdir(path.dirname(this.file), { recursive: true });
        await fs.writeFile(this.file, JSON.stringify(data, null, 2));
    }
}

export function activate(context: vscode.ExtensionContext) {
    const store = new Store(context);

    context.subscriptions.push(
        vscode.commands.registerCommand(
            'codeBlockSnippets.saveSelection',
            async () => {
                const editor = vscode.window.activeTextEditor;

                if (!editor || editor.selection.isEmpty) {
                    return vscode.window.showWarningMessage('Önce kod seçin.');
                }

                const code = editor.document.getText(editor.selection);
                const name = await vscode.window.showInputBox({
                    prompt: 'Snippet ismi'
                });

                if (!name) return;

               // await store.save(name.trim(), code);
              

                try {
                    const reviewedCode = await review(code);
                    // const document = await vscode.workspace.openTextDocument({
                    //     language: 'markdown',
                    //     content: await review(code)
                    // });

                     await store.save(name.trim(), reviewedCode);

                  //  await vscode.window.showTextDocument(document);

                    vscode.window.showInformationMessage(`"${name}" kaydedildi.`);
                } catch (error) {
                    vscode.window.showErrorMessage(`AI hatası: ${String(error)}`);
                }
            }
        ),

        vscode.commands.registerCommand(
            'codeBlockSnippets.replaceName',
            async () => {
                const editor = vscode.window.activeTextEditor;
                if (!editor) return;

                const range = editor.document.getWordRangeAtPosition(
                    editor.selection.active
                );

                if (!range) return;

                const snippets = await store.read();
                const code = snippets[editor.document.getText(range)];

                if (code) {
                    await editor.edit(edit => edit.replace(range, code));
                }
            }
        ),

        vscode.languages.registerCompletionItemProvider(
            { scheme: 'file' },
            {
                async provideCompletionItems() {
                    const snippets = await store.read();

                    return Object.entries(snippets).map(([name, code]) => {
                        const item = new vscode.CompletionItem(
                            name,
                            vscode.CompletionItemKind.Snippet
                        );

                        item.insertText = new vscode.SnippetString(
                            code.replace(/\$/g, '\\$')
                        );

                        item.detail = 'Kayıtlı kod bloğu';
                        return item;
                    });
                }
            }
        )
    );
}

async function review(code: string): Promise<string> {
    const response = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent',
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': "API_KEY"
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text:
                            'Bu kodu incele. Kodun şablonunu kullanarak dinamik yerleri kaldırarak snippet fonksiyon olacak şekilde türkçe yeniden yaz sadece şablonu yaz hiç bir şekilde yorum veya konuşma geçmesin:\n\n' +
                            code
                    }]
                }]
            })
        }
    );

    const data = await response.json() as any;

    if (!response.ok) {
        throw new Error(data.error?.message || response.statusText);
    }

    return data.candidates?.[0]?.content?.parts?.[0]?.text || 'AI cevap vermedi.';
}

export function deactivate() {}