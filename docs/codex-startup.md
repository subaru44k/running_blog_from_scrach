# 作業別ガイド

必要な節だけ参照する。資料を広く探すときは [ドキュメント索引](README.md) を使う。

## 設計書を更新する目安

迷ったら、変更後も既存の仕様説明が正しいか、新しく記録すべき約束事が増えるかを確認する。

| 作業 | 通常は設計書の更新不要 | 設計書を更新する例 |
| --- | --- | --- |
| サイト・SEO | 記事追加、タイトル修正、CSS調整 | URL規則、404の応答、canonical、robots、サイトマップの方針変更 |
| API・データ処理 | 既存仕様どおりに動くよう修正、内部の整理 | OAuthの戻り先、APIの入出力、PDFの保存先や削除条件の変更 |
| ビルド・運用 | 既存手順での検証やデプロイ | ビルドの前提、デプロイ先、AWSサービス間の役割分担の変更 |

設計を変える場合は [architecture.yaml](architecture.yaml) に反映する。
全体像が変わる場合は [architecture.md](architecture.md)、個別機能は [components](components/)、利用手順は [リポジトリのREADME](../README.md) など、影響する説明だけを合わせる。

## 主要サブシステム
- `astro-blog/`: Astro v5 の公開静的サイト。ブログ、`/pdf-compress/`、`/draw/`、`/games/`、`/running-pace/` などを提供する。
- `backend/draw/`: 30秒お絵描き採点ゲームの API Gateway + Lambda バックエンド。S3、DynamoDB、CloudFront 署名 URL、Secrets Manager、OpenAI と連携する。
- `admin-app/`: Express/EJS のローカル管理 UI と、月次サマリー生成・Garmin優先/Fitbitフォールバックの記事取込。共通入口は `scripts/import-workouts.js`、旧 `import-fitbit-workouts.js` も同じ処理を呼ぶ。
- `admin-app/scripts/garmin.sh`: Garminのローカル認証・ランニング詳細取得CLI。初回認証はユーザーのTTYで行い、tokenと取得物は `~/.garminconnect/` に保存する。記事生成は行わない。手順は `docs/runbooks/garmin-local.md`。
- `pdf-compress-service/`: Ghostscript 入り Lambda コンテナ。S3 の `uploads/` から PDF を読み、`outputs/` と `previews/` に書く。
- `lambdas/sign-upload-v3/`: PDF 用の S3 presigned POST を発行する Lambda。
- `lambdas/fitbit-callback/`: Fitbit OAuth callback を受け、token payload を S3 に保存する Lambda。
- `lambdas/pdf-compress-cleanup/`, `lambdas/pdf-compress-kill-switch/`: PDF 圧縮の一時ファイル削除と緊急遮断用 Lambda。
- `tools/draw-evaluation/`: 本番に書き込まないお絵描きreference評価・レビュー基盤。AI APIを呼ばず、サブスクリプションCodexで画像評価しJSONを取り込む。手順は[評価ツールのREADME](../tools/draw-evaluation/README.md)。

## よく使う確認コマンド

リポジトリのルートで、変更箇所に合うものを選ぶ。記事の確認には記事生成を省くクイックビルドは使わない。

- Astro 通常ビルド: `npm run build --prefix astro-blog`
- Astro クイックビルド: `npm run build:quick --prefix astro-blog`
- Astro 出力比較: `npm run compare:dist --prefix astro-blog`
- Astro sanity check: `node astro-blog/scripts/sanity-check.mjs astro-blog/dist`
- Draw backend build: `npm run build --prefix backend/draw`
- Draw backend typecheck: `npm run typecheck --prefix backend/draw`

## 運用・外部連携

- AWS CLI の標準プロファイルは `codex-prod`。リソース名とリージョンは [AWSリソース一覧](aws-resources.md) を参照する。秘密値は記載せず、名前や保管場所だけを残す。
- PDF圧縮のTTL、サイズ上限、緊急停止は [運用パラメータ](ops-parameters.md) を参照する。
- 検証・デプロイは [手順書](runbooks/)、用途別の作業例は [プロンプト集](prompts/README.md) にある。
- Drawの過去データ移行記録とバックアップについては [再採点](runbooks/draw-rescore-history.md) と [WebP移行](runbooks/draw-image-migration.md) を参照する。
