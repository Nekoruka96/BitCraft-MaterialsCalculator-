# BitCraftMaterialsCalculator (BMC) / Bitcraft素材計算機

MMORPG「**BitCraft Online**」向けの非公式クラフト依存関係・必要素材計算 Web アプリケーションです。

- **日本語名**: Bitcraft素材計算機
- **英語名 / 略称**: BitCraftMaterialsCalculator (`BMC`)
- **対応言語**: BitCraft 公式サポート **10言語**（日本語 / English / Français / Deutsch / Polski / Português (BR) / Русский / 简体中文 / Español (LATAM) / 繁體中文）

---

## 主な機能

1. **全アイテム図鑑（グリッド / カード切替）＆ 複数同時選択**
   - ティア・種類グループ・名前（多言語/英語/ID/タグ）で高速検索・絞り込み。
   - 複数アイテムを同時に選択（例: 精製板材×5 ＋ 精製布×5）して共通素材・中間素材・所持在庫を一括合算。
   - 任意の組み合わせを **プリセット** としてブラウザに保存・呼出・編集・名前変更・削除可能。
2. **必要素材リスト（採取リソース ＋ 加工が必要な中間素材）**
   - 採取・加工・採取加工・育成を色分け・作業所名付きで表示（在庫で充足したものは自動除外）。
   - 「加工が必要な中間素材も表示」のON/OFF切替およびワンクリックでクリップボードへコピー。
3. **直交トーナメント表風クラフトツリー（順引き / 逆引き）**
   - カードとの線接触・重複ラインを回避する直交コリドールーティング。
   - 1024px 閾値で縦展開 / 横展開を自動切替。左下L字コントロールで拡大・縮小・全体表示・可読サイズ・順引き/逆引き・縦/横・間引きON/OFFを操作可能。
4. **Bitjita プレイヤー・倉庫リアルタイム連携（任意機能）**
   - 手持ち・ツールベルト・リージョン別銀行・乗り物（馬/荷車/船）・個人ハウス・クレーム倉庫をすべて個別にON/OFFして在庫を自動間引き。
   - 各アイテムの保管場所内訳（どのチェスト/銀行に何個あるか）を検索・確認可能。
5. **10言語切替 ＆ テーマ切替（ライト/ダーク）**
   - ヘッダーの簡素な言語ボタン（`JPN` / `ENG` 等）から公式10言語へ即時切替。
   - 目にやさしいクリーム系ライトテーマ（デフォルト）と濃青グレー系ダークテーマを切替・起動時デフォルト保存可能。

---

## ローカル起動・データ更新

```bash
npm install
npm run dev
```

Windows の場合は `start-app.bat` をダブルクリックするだけでも起動します。

### ゲームデータ・公式翻訳の更新

- `npm run import-data`: `raw_game_data/` 内の公式JSONから `src/data/items.json` / `src/data/recipes.json` を再生成
- `npm run sync-i18n`: 日本語辞書（`src/data/ja_translations.json`）を双方向同期
- `npm run sync-all-i18n`: `cdn.brico.app/I18N/` から公式10言語CSVを取得し、`public/i18n/*.json` を一括生成（`--force` で強制再取得）

---

## Cloudflare Workers + GitHub での公開手順

本リポジトリには以下が含まれており、**静的サイト配信 ＋ `/api/bitjita/*` CORS回避プロキシ** がそのまま Cloudflare Workers で動作します。

- `wrangler.jsonc`（Workers Static Assets 設定）
- `worker/index.ts`（`/api/bitjita/*` プロキシ ＆ `ASSETS` 配信）
- `.github/workflows/deploy.yml`（GitHub Actions 自動デプロイ用）

### 方法A: Cloudflare ダッシュボードから直接 GitHub 連携（最も簡単・推奨）

1. このプロジェクトを GitHub のリポジトリへ push します。
2. [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Compute (Workers) → Workers & Pages → Create → Import a repository** を開きます。
3. 作成した GitHub リポジトリを選択します。
4. ビルド設定を入力して **Deploy** をクリックします：
   - **Build command**: `npm run build`
   - **Deploy command**: `npx wrangler deploy`
5. 以降、`main` ブランチへ push するたびに自動でビルド＆公開されます（`.github/workflows/deploy.yml` のシークレット設定も不要です）。

### 方法B: GitHub Actions で自動デプロイ

1. GitHub リポジトリの **Settings → Secrets and variables → Actions** に以下2つを登録します：
   - `CLOUDFLARE_API_TOKEN`（Cloudflare で `Edit Cloudflare Workers` テンプレートで作成）
   - `CLOUDFLARE_ACCOUNT_ID`（Cloudflare ダッシュボード右上の Account ID）
2. `main` ブランチへ push すると `.github/workflows/deploy.yml` が自動実行されます。

---

## 支援（任意 / Optional Tip）

BMC は全機能完全無料・広告なしで公開しています。もしお役に立ちましたら、任意のチップで応援いただけます（限定機能や見返りはありません）。

- Ko-fi: https://ko-fi.com/nekoruka96

---

## ライセンス・権利表記

- **非公式ファンメイドツール**: 本ツールは MMORPG「BitCraft Online」の非公式ファンメイドツールであり、Clockwork Labs との提携・承認関係はありません（Unofficial fan-made tool. Not affiliated with or endorsed by Clockwork Labs）。
- **プログラムコード**: `LICENSE`（MIT License）に準拠します。
- **ゲームデータ・アイコン・公式翻訳データ**: 著作権はすべて **Clockwork Labs** に帰属し、BitCraft Community License（および EULA）の非商用ルールに準拠して利用しています。
- **データ・APIクレジット**: BitCraftToolBox（`BitCraft_GameData` / Brico）、Bitjita 公開 API。
