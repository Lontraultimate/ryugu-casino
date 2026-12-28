# 竜宮カジノ

海の底のカジノを歩きまわる、ブラウザゲームです。スマホでもPCでも、名前を入れるだけで遊べます。

- パールと竜玉はゲームの中だけのものです。本物のお金での購入も、換金もできません。
- 登場人物は全員、架空の大人です。

## 中身

- `index.html` と `*.js`、`img/`：ゲーム本体（GitHub Pagesでそのまま動きます）
- `config.js`：Firebaseの接続先（ブラウザに渡る公開用の値）
- `firebase/database.rules.json`：Firebase Realtime Databaseのルール
- `vendor/`：Firebase JavaScript SDK（Apache License 2.0）
