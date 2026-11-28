"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));

class Store {
    file;
    constructor(context) {
        this.file = path.join(context.globalStorageUri.fsPath, 'snippets.json');
    }
    async read() {
        try {
            return JSON.parse(await fs.readFile(this.file, 'utf8'));
        }
        catch {
            return {};
        }
    }
    async save(name, code) {
        const data = await this.read();
        data[name] = code;
        await fs.mkdir(path.dirname(this.file), { recursive: true });
        await fs.writeFile(this.file, JSON.stringify(data, null, 2));
    }
}
function activate(context) {
    const store = new Store(context);
    context.subscriptions.push(vscode.commands.registerCommand('codeBlockSnippets.saveSelection', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor || editor.selection.isEmpty) {
            return vscode.window.showWarningMessage('Önce kod seçin.');
        }
        const code = editor.document.getText(editor.selection);
        const name = await vscode.window.showInputBox({
            prompt: 'Snippet ismi'
        });
        if (!name)
            return;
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
        }
        catch (error) {
            vscode.window.showErrorMessage(`AI hatası: ${String(error)}`);
        }
    }), vscode.commands.registerCommand('codeBlockSnippets.replaceName', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor)
            return;
        const range = editor.document.getWordRangeAtPosition(editor.selection.active);
        if (!range)
            return;
        const snippets = await store.read();
        const code = snippets[editor.document.getText(range)];
        if (code) {
            await editor.edit(edit => edit.replace(range, code));
        }
    }), vscode.languages.registerCompletionItemProvider({ scheme: 'file' }, {
        async provideCompletionItems() {
            const snippets = await store.read();
            return Object.entries(snippets).map(([name, code]) => {
                const item = new vscode.CompletionItem(name, vscode.CompletionItemKind.Snippet);
                item.insertText = new vscode.SnippetString(code.replace(/\$/g, '\\$'));
                item.detail = 'Kayıtlı kod bloğu';
                return item;
            });
        }
    }));
}
async function review(code) {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': "API_KEY"
        },
        body: JSON.stringify({
            contents: [{
                    parts: [{
                            text: 'Bu kodu incele. Kodun şablonunu kullanarak dinamik yerleri kaldırarak snippet fonksiyon olacak şekilde türkçe yeniden yaz sadece şablonu yaz hiç bir şekilde yorum veya konuşma geçmesin:\n\n' +
                                code
                        }]
                }]
        })
    });
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error?.message || response.statusText);
    }
    return data.candidates?.[0]?.content?.parts?.[0]?.text || 'AI cevap vermedi.';
}
function deactivate() { }
