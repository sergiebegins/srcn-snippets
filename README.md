# Code Block Snippets

Seçili kodu bir isimle kaydeder ve bu isim yazıldığında kayıtlı kodu editöre ekler.
Kayıtlar VS Code'un extension storage klasöründeki `snippets.json` dosyasında tutulur.

## En kolay kurulum — npm gerekmez

1. Bu klasörü şu konuma kopyalayın:

   `%USERPROFILE%\.vscode\extensions\local.code-block-snippets-0.0.1`

2. VS Code'u tamamen kapatıp yeniden açın.
3. `Ctrl+Shift+P` açıp `Developer: Reload Window` da çalıştırabilirsiniz.

Zip içindeki derlenmiş `out/extension.js` hazır olduğu için `npm install` gerekmez.

## Geliştirici olarak çalıştırma

```powershell
npm config set registry https://registry.npmjs.org/
npm install
npm run compile
```

Sonra VS Code içinde `F5` tuşuna basın.

## Kullanım

### Seçili kodu kaydet

1. Kodu seçin.
2. `Ctrl+Alt+S` basın.
3. Bir isim yazın. Örnek: `userService`.

### Kayıtlı kodu ekle

Editörde kayıt adını yazın. Otomatik tamamlama önerisini `Enter` veya `Tab` ile seçin.
Öneri görünmezse `Ctrl+Space` basın.

Alternatif olarak kayıt adının üzerine gelip `Ctrl+Alt+R` basabilirsiniz.
