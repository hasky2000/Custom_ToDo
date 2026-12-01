# Custom ToDo 引き継ぎ資料

学生の授業内で作成するTODOアプリです。この資料は、Windowsの共同開発者と、そのPCで作業するAI向けの環境構築・開発再開手順です。

- 調査日：2026年10月20日
- 調査時のコード：`main` / `3f94814`（本資料追加前）
- 標準環境：Windows + WSL2のUbuntu + Docker Desktop（Linuxコンテナ）
- 再現する範囲：各自の空のDBから新規登録して開発を再開する。作者のアカウント・TODO・パスワードは不要。
- 完了条件：画面表示、アカウント登録、TODO操作、設定保存、すべての自動テストを確認する。

## 1. 最初にAIへ渡す依頼文

このファイルとリポジトリを、ファイルの読み書き・コマンド実行ができるAIに渡してください。チャット専用のAIを使う場合、コマンド実行は共同開発者が担当します。

```text
Custom ToDoの開発環境を、このWindows PCに構築してください。
まずAGENTS.mdとdocs/HANDOVER.mdを読み、実際の設定ファイルとの整合を確認してください。
WSL2のUbuntuとDocker Desktopを使い、空のDBから開発を再開する方針です。

1. 現在のOS、実行シェル、WSL、Docker、チェックアウトの状態を調べる。
2. 導入済みのものを再利用し、不足分だけ準備する。
3. 各手順の成功条件を満たしてから次に進む。
4. 既存の.env、未コミット変更、DB、他のプロジェクトを保持する。
   パスワードや.envの全文をチャット・ログに出さない。
5. 失敗したら資料の診断手順に従い、原因に対応する範囲だけ修正して再確認する。
   DB削除、git reset --hard、無関係な環境変更で解決しない。
6. 再起動、管理者権限、Ubuntuの初回ユーザー作成、GitHub認証、
   GUI設定など自分で操作できない箇所は、必要な操作と再開地点を具体的に示す。
7. 起動とテストを実行し、ブラウザーを操作できれば画面も確認する。
   操作できない場合は、画面の確認項目を人間へ引き継ぐ。
8. 最後に、使用環境、チェックアウトのコミット、アクセスURL、
   サービス状態、テスト結果、画面の確認結果、未完了項目を報告する。

資料と実際のファイルに差がある場合は現物を優先し、差を報告してください。
セットアップのためにアプリの機能や依存バージョンを勝手に変更しないでください。
```

以降の `~/Projects/Custom_ToDo` は共同開発者のUbuntu内のパスです。作者の `/home/hasky/...` を作る必要はありません。Windows側から実行するAIは、Ubuntuのターミナルに切り替えるか `wsl.exe -d Ubuntu -- bash -lc 'コマンド'` を使ってください。後者は呼び出しごとに作業ディレクトリを明示します。

## 2. 環境一覧

### アプリを再現する設定

| 項目 | 設定・用途 | 確認元 |
| --- | --- | --- |
| Webサーバー | `php:8.4.27-apache`、PDO PostgreSQL拡張 | `Dockerfile` |
| 公開ディレクトリ | コンテナ内 `/var/www/html/public` | `Dockerfile` |
| PHPソース | `src` を `/var/www/html` にマウント | `compose.yaml` |
| データベース | `postgres:17` | `compose.yaml` |
| CSS用Node.js | `node:22.23.4-bookworm-slim`、ユーザー `node` | `compose.yaml` |
| CSSツール | Tailwind CSS / CLI `4.1.13` | `package.json` |
| 依存関係の固定 | `package-lock.json`、インストールは `npm ci` | `package-lock.json` |
| ブラウザーのURL | このPCは `http://localhost:8080`、同じLANの別端末は `http://ホストのLAN側IPv4アドレス:8080`。`0.0.0.0:8080` → コンテナの80番 | `compose.yaml` |
| DB接続 | Compose内部の `db:5432`。ホストにはDBポートを公開しない | `compose.yaml` |
| DBの永続化 | Compose管理の名前付きボリューム `postgres_data` | `compose.yaml` |
| 初期化SQL | `database/init/001` ～ `010` の順 | `database/init` |
| フロントエンド | PHPの画面 + JavaScript + CSS。フロント用サーバーは不要 | `src/public` |
| 外部アクセス | Dockerイメージ、npm、Tailwind CDN、Google Fonts、GitHub | 各設定・画面 |

PHP、Node.js、npm、PostgreSQLをWindowsやUbuntuに個別インストールする必要はありません。PHPとNode.jsは2026年10月27日にセキュリティ修正版のパッチバージョンへ固定しました。今後の修正版公開時にはタグを更新して再取得・再ビルドしてください。PostgreSQLはメジャーバージョンのタグ指定です。

### 作者のホスト環境（参考値）

| 項目 | 調査時の値 |
| --- | --- |
| OS / カーネル | EndeavourOS / Linux `7.2.7-arch1-1`、x86_64 |
| Docker / Compose | `29.7.2` / `5.5.1` |
| ホストPHP | `8.5.11` |
| ホストNode.js / npm | `24.19.0` / `11.17.0` |
| Git | `2.56.0` |
| Gitリモート | `github.com/hasky2000/Custom_ToDo` |

ホストのバージョンを揃える必要はありません。コンテナ設定を環境再現の基準にします。調査時は `.env` と `node_modules` が存在しましたが、これらはGitでは共有されません。

## 3. Windows・WSL・Dockerの準備

### 3.1 現在の状態を確認する

**実行場所：WindowsのPowerShell。** まず通常権限で確認します。

```powershell
wsl --version
wsl --list --verbose
docker version
docker compose version
```

成功条件は、UbuntuがWSLのVERSION `2`、DockerがClientとServer両方の情報を返し、Composeが利用できることです。未導入やDocker停止の場合は次へ進みます。Ubuntuの登録名が異なる場合、以降の `-d Ubuntu` は実際の名前に置き換えます。

### 3.2 不足しているものを導入する

1. WSLが未導入なら、**管理者PowerShell**で次を実行します。

   ```powershell
   wsl --install -d Ubuntu
   ```

2. 再起動が必要なら再起動し、Ubuntuを開いてLinux用ユーザー名・パスワードを作成します。AIへパスワードを渡す必要はありません。
3. 既存のUbuntuがWSL1なら、PowerShellで `wsl --set-version Ubuntu 2` を実行します。WSL更新が必要なら `wsl --update` を実行します。
4. [Docker Desktop公式手順](https://docs.docker.com/desktop/setup/install/windows-install/)で、PCのCPUに合うWindows版を導入して起動します。OS・メモリー・仮想化などの要件も同ページで確認します。
5. Docker DesktopでWSL2エンジンを使い、**Settings → Resources → WSL Integration**で作業用Ubuntuを有効にして適用します。Linuxコンテナを使用します。WSL2の設定は環境によって既定で有効です。

Ubuntu内に別のDocker Engineを追加する必要はありません。既に独自のDocker環境がある場合は、削除せず接続先と競合の有無を確認してください。

参考：[MicrosoftのWSL導入](https://learn.microsoft.com/en-us/windows/wsl/install)、[DockerのWSL連携](https://docs.docker.com/desktop/features/wsl/)。

**再開地点：** 再起動やGUI設定後は3.1を再確認し、Ubuntuを開いて次を実行します。

```bash
uname -s
docker info --format '{{.OSType}}'
docker compose version
```

成功条件は順に `Linux`、`linux`、Composeのバージョンが返ることです。以降のコマンドは、明示した箇所を除きすべて**WSLのUbuntu / Bash**で実行します。

## 4. コード取得・初回起動

### 4.1 リポジトリを取得する

Gitとcurlがない場合だけUbuntuに導入します。

```bash
sudo apt-get update
sudo apt-get install -y git curl
```

新規取得の場合は次を実行します。作業場所はUbuntuのホーム以下に置きます。

```bash
mkdir -p ~/Projects
cd ~/Projects
git -c core.autocrlf=input clone https://github.com/hasky2000/Custom_ToDo.git
cd Custom_ToDo
git status --short --branch
git log -1 --oneline
```

取得先が既に存在する場合は再取得せず、そこへ移動して `git remote -v` と `git status --short --branch` を確認します。未コミット変更がある場合は保持します。更新方法は8章を参照してください。

GitHub認証が必要なら共同開発者自身のアカウントとリポジトリのアクセス権を使います。作者のSSH鍵は不要です。認証情報をURLや資料に書かないでください。

成功条件は、プロジェクト直下に `compose.yaml`、`Dockerfile`、`.env.example`、`package-lock.json` があることです。

### 4.2 `.env` を用意する

**実行場所：Ubuntuのプロジェクト直下。** 以降もこのディレクトリを使います。

```bash
cd ~/Projects/Custom_ToDo
bash scripts/setup-env.sh
docker compose config --quiet
```

このコマンドは `.env` がない場合だけ作成し、DB用パスワードをランダムに生成します。既存の `.env` がある場合は値を保持し、必須項目の有無を確認します。手動で `.env` を作成する場合は、空欄の `POSTGRES_PASSWORD` に十分な長さのランダムな値を設定してください。既にDBがある場合、`.env` のパスワードだけを変えてもDB側には反映されません。

| 変数 | 新規環境の値 | 意味 |
| --- | --- | --- |
| `DB_HOST` | `db` | Compose内のDBサービス名。`localhost` にしない |
| `DB_PORT` | `5432` | DBのコンテナ内ポート |
| `POSTGRES_DB` | `todo_db` | アプリ用DB名 |
| `POSTGRES_USER` | `todo_user` | DB接続ユーザー |
| `POSTGRES_PASSWORD` | 上のコマンドで生成 | DB接続用。アプリのログイン用とは別 |

成功条件は `docker compose config --quiet` が終了コード0で終わり、変数不足の警告が出ないことです。通常の `docker compose config` はパスワードを表示するため、共有する診断には `--quiet` を使用します。

### 4.3 依存関係の導入と起動

```bash
docker compose run --rm --no-deps node npm ci
docker compose up -d --build
docker compose ps -a
curl --fail --silent --show-error -o /dev/null -w '%{http_code}\n' http://localhost:8080/
curl --silent --show-error -o /dev/null -w '%{http_code}\n' http://localhost:8080/api/me.php
```

成功条件：

- `npm ci` と起動コマンドが成功する。
- `php`、`db`、`node` が稼働し、`db` が `healthy` になる。初回はイメージ取得とビルドに時間がかかる。
- トップページがHTTP `200`、未ログインの `me.php` がHTTP `401` を返す。後者は正常。
- Windowsのブラウザーで `http://localhost:8080` を開くとログイン・登録画面が出る。

同じLANの別端末から開く場合は、Dockerを動かしているPCのLAN側IPv4アドレスを使います。Linuxでは `ip -4 address`、Windowsでは `ipconfig` で確認できます。別端末の `localhost` はその端末自身を指すため、ホストPCのアドレスに置き換えてください。接続できない場合は、ホストPCのファイアウォールとWi-Fiの端末間通信制限を確認します。Windows / WSL2でのLAN接続は本資料では実機未確認です。

DBの初期化SQLは空のデータ領域の初回起動時に順番に実行されます。既存データがある場合は自動再実行されません。`node` はCSSの変更監視で動き続けます。監視コマンドの `--watch=always` は、バックグラウンド起動で標準入力が閉じても監視を継続するために指定しています。

## 5. テストと画面確認

### 5.1 自動テスト

**実行場所：Ubuntuのプロジェクト直下。** `php` と `db` の起動完了後、次を1つずつ実行します。

```bash
docker compose run --rm --no-deps node npm run test:settings-sharing
docker compose run --rm --no-deps node npm run test:task-schedule
docker compose run --rm --no-deps node npm run test:calendar
docker compose run --rm --no-deps node npm run test:task-completion
docker compose run --rm --no-deps node npm run test:notifications
docker compose run --rm --no-deps node npm run test:task-drag
docker compose run --rm --no-deps node npm run test:task-colors
docker compose run --rm --no-deps node npm run test:task-recurrence
docker compose run --rm --no-deps node npm run test:password-change
bash tests/run.sh recurrence
bash tests/run.sh api
bash tests/run.sh appearance
```

| テスト | 確認内容 | 成功条件 |
| --- | --- | --- |
| `test:settings-sharing` | 配色の共有形式、不正値、保存ボタンからの保存順序、保存失敗・ログアウト時の扱い、未保存プレビュー・取り消し・再読み込み | 全件成功・終了コード0 |
| `test:task-schedule` | 3種類の表示、開始・締切の境界、残り時間、日付分類、タイムゾーン | 全件成功・終了コード0 |
| `test:calendar` | 締切日への配置、期間の帯・段分け、週・月・年またぎ、うるう年・夏時間、期限なし、月送り・日付選択・編集・完了・ログアウト | 全件成功・終了コード0 |
| `test:task-completion` | 2.5秒の猶予、チェック解除、消去時のトランジション、進捗100%の確認ポップアップ、一覧再描画、複数タスク、通信失敗・ログアウト時の扱い | 全件成功・終了コード0 |
| `test:notifications` | 削除・完了などの操作成功時に通知しないこと、エラーの維持、手動で閉じる操作、画面移動・ログアウト時の消去 | 全件成功・終了コード0 |
| `test:task-drag` | 見出しからのドラッグ、チェック・開閉周辺の除外、通常クリック、並び順の保存、Escape、見出しのキーボード操作 | 全件成功・終了コード0 |
| `test:task-colors` | 16色の選択、タスクごとの保存、再取得、標準への復旧、通信失敗・ログアウト時の扱い、アーカイブの配色 | 全件成功・終了コード0 |
| `test:task-recurrence` | 作成・編集の詳細設定、毎月・毎週・毎日、入力検証、次回分の一覧表示 | 全件成功・終了コード0 |
| `recurrence` | 月末・うるう年・曜日・夏時間・タイムゾーン・期間の次回日時計算。DBは使用しない | 全件成功・終了コード0 |
| `test:password-change` | 画面遷移、送信の成功・失敗、重複送信防止、画面移動時の入力消去、登録・変更画面の確認欄エラーと修正後の表示 | 全件成功・終了コード0 |
| `api` | 認証、並べ替え、完了・復元、配色、他ユーザーとの分離など | 検証件数が出て終了コード0 |
| `appearance` | 枠・ブラー・影・フォントの保存と不正値など | 検証件数が出て終了コード0 |

APIと表示設定テストは一時的な `custom_todo_test_*` DBを作成し、初期化SQLを適用して検証後に削除します。開発用DBを対象にしません。テスト内のPHPサーバーはコンテナ内の8091番を使用し、ホストへの公開は不要です。2種類のPHPテストは同時に実行しないでください。

PHPの構文確認が必要な場合：

```bash
docker compose exec -T php sh -c 'for file in app/*.php public/*.php public/api/*.php; do php -l "$file" || exit 1; done'
```

### 5.2 ブラウザー確認

Windowsのブラウザーで以下を確認します。AIが画面操作できない場合は共同開発者が実施し、結果をAIに返してください。

1. 自分用のメールアドレスと8文字以上のパスワードで新規登録する。確認欄にも同じパスワードを入力する。登録・パスワード変更の両画面では、不一致の案内が確認欄の下だけに表示され、一致するように直すと消えることを確認する。確認欄が空の場合は不一致の案内を出さず、送信時に必須入力として案内する。
2. 「日時なし」「期限のみ」「開始・終了あり」のTODOを追加し、種類ラベルと残り時間を確認する。
3. 種類・内容・開始日時・締切日時を編集し、進捗を変更する。終了が開始以前の入力は拒否されることも確認する。「編集」「削除」と同じ行の右端にある小さい色ボタンから16色を選び、カード左端に色のラインが付くこと、背景・文字色は変わらないこと、再読み込み後も保持すること、「標準に戻す」でラインが消えることも確認する。
4. 同じ締切日のTODOを2件用意し、見出しのタイトル・日時・余白からドラッグして並べ替え、再読み込み後も順序が残ることを確認する。チェックボックスと開閉ボタンの外周12pxまではドラッグ対象外とする。通常のクリックでは詳細を開閉し、ドラッグ後には誤って開閉しないこと、見出しにフォーカスして上下キーでも並べ替えできることを確認する。日付をまたいだ並べ替えは行わない。
5. チェックで完了させるとホームに不透明度50%で2.5秒間残り、その間にチェックを外すと元の進捗・並び順で未完了に戻ることを確認する。取り消さなければ完了を保存し、カードが滑らかに消えてアーカイブへ移る。進捗100%の保存ではアプリ内の確認ポップアップが開き、キャンセルで元の進捗へ戻り、「完了する」で猶予・消去アニメーションなしにアーカイブへ移ることを確認する。
6. アーカイブで検索し、復元する。未完了・進捗0%で一覧の末尾へ戻ることを確認する。
7. 配色テンプレート、枠の太さ、影・ブラー・フォントを変更する。保存前はプレビューだけが変わり、再読み込みすると元の保存済み設定へ戻ることを確認する。「保存」を押して「表示設定を保存しました。」を確認し、再読み込み後も設定が残ることを確認する。
8. 配色ページの「カラーを初期設定に戻す」で配色だけが戻り、表示設定を保持することを確認する。配色の共有文字列をエクスポート・インポートする。共有されるのは色で、枠などの表示設定は含まれない。
9. TODOを削除し、ログアウト・再ログインできることを確認する。
10. ログイン・新規登録・パスワード変更の全6欄で、入力欄内の目のアイコンから表示・非表示を個別に切り替えられ、入力内容が変わらないことを確認する。表示中は斜線付きの目に切り替わり、画面移動・フォームのリセット後は非表示に戻る。
11. 作成・編集画面の「繰り返し」で詳細を開き、毎月の日付（カレンダー）・毎週の曜日・毎日の時刻を指定できることを確認する。再編集で設定が保持され、完了すると元のタスクをアーカイブに残して次回分を1件作ること、繰り返しボタンをオフにして保存すると解除できることも確認する。

画面未確認やテスト失敗が残る場合は「構築完了」とせず、残っている確認項目を報告します。

## 6. 構成と実装済み機能

```text
compose.yaml              php・db・nodeの構成
Dockerfile                PHP/ApacheとPDO PostgreSQL拡張
.env.example              共有用の環境変数ひな形
database/init/            DB初期化・既存構造への追加SQL
src/app/                  DB接続、セッション、並び順の共通処理
src/public/index.php      ログイン・TODO・アーカイブ・設定などの画面
src/public/api/            JSONを扱うPHP API
src/public/assets/        JavaScriptと生成済みCSS
src/css/input.css         配色の初期値・画面共通CSSの編集元
tests/                    自動テスト
```

### データと認証

| テーブル | 主な内容 |
| --- | --- |
| `users` | メールアドレス、一意なID、パスワードハッシュ、登録日時 |
| `tasks` | ユーザーID、タイトル・内容、予定日時、進捗0～100、完了状態・日時、並び順、ライン色、繰り返し設定・生成元 |
| `user_colors` | ユーザーごとの配色・表示設定をJSONBで保存 |

`tasks` と `user_colors` は `users` を参照します。APIはセッションからユーザーIDを取得して、そのユーザーのデータを扱います。セッションCookie名は `custom_todo_session`、パスワードは `password_hash` / `password_verify` で処理します。PHPコンテナを作り直した後は再ログインが必要になる場合があります。

配色・表示設定は「保存」ボタンを押したときだけDBへ保存し、確定済みの設定をブラウザーの `custom-todo-settings-v1:<ユーザーID>` にキャッシュします。未保存のプレビューは別ページ・別の設定カテゴリへの移動、再読み込み・ログアウトで破棄し、旧形式の未保存キャッシュも自動送信しません。移動前に保存ボタンを押していた場合は、その保存結果を受け取って反映します。保存操作が続いた場合はキューで順番に実行し、別アカウントへの応答混入を防ぎます。

### API一覧

URLはすべて `/api/<ファイル名>`。リクエスト・レスポンスはJSON、認証は同じサイトのCookieを使います。成功は原則 `data`、エラーは `error` に格納します。

| ファイル名 | メソッド | 認証 | 用途・主な入力 |
| --- | --- | --- | --- |
| `register.php` | POST | 不要 | `email`, `password`, `password_confirmation` |
| `login.php` | POST | 不要 | `email`, `password` |
| `logout.php` | POST | 不要 | セッション終了 |
| `change_password.php` | POST | 必要 | 現在のパスワードと新しいパスワード2欄の一致を確認してハッシュを更新。`current_password`, `new_password`, `new_password_confirmation`。Content-Typeはapplication/json |
| `me.php` | GETで利用 | 必要 | ログイン中のユーザー。現実装にメソッド制限なし |
| `get_tasks.php` | GET | 必要 | 未完了の一覧を保存済み順序で取得 |
| `add_task.php` | POST | 必要 | `title`, `content`, `task_type`, `starts_at`, `scheduled_at`。繰り返しは `repeat_type`, `repeat_day`, `repeat_time`, `repeat_timezone` |
| `edit_task.php` | PATCH | 必要 | `id`, `title`, `content`, `task_type`, `starts_at`, `scheduled_at`。繰り返しの入力項目は追加と共通 |
| `update_task.php` | PATCH | 必要 | `id`, `progress` |
| `set_task_color.php` | PATCH | 必要 | `id`, `background_color`：共通の16色のHEX、または標準に戻す `null`。未完了の自分のタスクだけを変更 |
| `reorder_task.php` | PATCH | 必要 | `task_ids`：未完了TODO全件の整数IDを新しい順序で指定 |
| `complete_task.php` | PATCH | 必要 | `id`。完了したタスクを `data`、生成した次回分（なければ `null`）を `next_task` に返す。進捗100%の更新も同じ処理 |
| `get_completed_tasks.php` | GET | 必要 | 完了済み一覧を完了日時の降順で取得 |
| `restore_task.php` | PATCH | 必要 | `id`。進捗0%、未完了、末尾へ復元 |
| `delete_task.php` | DELETE | 必要 | `id` |
| `colors.php` | GET / PUT | 必要 | 配色・表示設定の取得と保存 |

日時をAPIに直接渡す場合は `2026-10-21T10:00:00+09:00` のようにタイムゾーンを含めます。新しく指定する日時は現在時刻以降にします。既存の日時を変えなければ、開始・締切後もタイトルや内容を編集できます。`colors.php` のPUTでは `colors` オブジェクトが必須で、色は6桁HEXです。`appearance` は任意で、省略時は保存済み設定を保持します。詳しい入力判定は各PHPとテストが基準です。

### 配色テンプレートと初期配色への復旧

テンプレートは公開ディレクトリ外の `src/app/color_templates.json` で管理します。`templates` にID・名前・17項目の色を持ち、`default_id` に初期配色のIDを指定します。カレンダー全体・曜日欄・休日の背景色も配色ページから変更できます。標準ではブルー（初期配色）・グリーン・ウォーム・ダークの4種類です。画面からテンプレートを編集する機能はありません。旧14色の共有文字列はカレンダーの色を補完して取り込めます。

PHPはJSONのカラーコード・項目数・IDの重複・文字と背景のRGB差を検証します。画面の初期CSS、JavaScriptの初期値、APIの入力判定は同じ初期テンプレートを使います。テンプレートの選択は配色のプレビューだけを変更し、フォント・枠・効果の設定を保持します。「保存」で確定します。

「変更を取り消す」は、未保存の入力とプレビューを最後に保存した配色・表示設定へまとめて戻します。保存待ちの要求は破棄します。すでに保存通信中の場合は、その完了後に取り消し先の設定を復元保存し、古い通信で配色が残ることを防ぎます。復元保存に失敗した場合は未保存として再試行を案内します。通信中でない通常の取り消しではAPIへ送信しません。

枠・効果の「カードの枠の太さ」は、TODOのタスク枠などに適用します。設定プレビューには入力欄・カード・ボタンの見本を置き、0〜6pxの変更を保存前に確認できます。

配色ページの「変更を取り消す」の右に「カラーを初期設定に戻す」を配置しています。このボタンと結果メッセージは固定の背景・文字・枠・フォントで表示し、ユーザーの配色やボタン枠の設定に影響されません。テンプレートボタンの背景・文字は現在の配色を使い、色見本で各テンプレートの色を示します。初期化もプレビューだけを変更します。別の表示項目に不正な入力がある場合は修正してから「保存」を押します。

初期配色への復旧では `colors` を空のオブジェクトにして、初期テンプレートを使います。共有文字列の取り込みもプレビューに留めます。どちらも「保存」を押すと確定し、保存失敗時は再試行の案内を出します。

### タスクのライン色

作成画面でも共通の色ボタンと16色パレットを表示し、選択した色を「追加する」でTODOと一緒に保存します。色の未指定は標準の `null` とし、追加に成功したら次の新規TODOの色選択を標準に戻します。作成APIでも編集APIと同じ16色の検証を行います。

タスク固有の16色は `src/app/task_colors.json` で管理し、画面とAPIが同じパレットを参照します。色はカード左端の幅12pxのラインとして表示し、背景・文字には共通テーマの配色を使います。カード・内部のボタン・進捗欄・色パレットの角丸は8pxに統一します。ライン付きのカードは、ライン幅12pxに内側の余白20pxを加えた32pxを左のpaddingに確保します。色選択ボタンは「編集」「削除」の行の右端に置き、隣に「色の変更」と表示します。パレットはボタンの上に開きます。編集画面の色選択は「変更を保存」で内容と一緒に確定し、キャンセルでは変更しません。色は16色または標準の `null` に制限し、不正な色を含む編集は全体を拒否します。既存互換のため保存項目名は `tasks.background_color` を維持します。進捗変更・完了・復元で色は保持します。既存DBには `009_add_task_background_color.sql` の適用が必要です。

### タスクの種類と残り時間

`scheduled_at` は従来の列を引き継ぎ、締切（期間タスクでは終了日時）として扱います。種類を送らない旧API形式は、予定日時の有無から「期限のみ」「日時なし」を判定します。

| `task_type` | 表示 | `starts_at` | `scheduled_at` |
| --- | --- | --- | --- |
| `unscheduled` | 日時なし | null | null |
| `deadline` | 期限のみ | null | 必須 |
| `period` | 期間あり | 必須 | 必須・開始より後 |

TODO一覧はブラウザーの現地日付を使い、締切日の昇順に分類します。期間タスクは終了日で分類し、日時なしは末尾の別枠にまとめます。同じ日付内では保存済みの並び順を維持し、ドラッグ・キーボードで変更できます。「今日」「明日」の表示は日付が変わると更新します。

### タスクのカレンダー

フッターは「TODO」「カレンダー」「設定」の3項目です。設定タブは従来のマイページを開き、アーカイブ・表示設定・アカウントへ移動できます。既存の `#my` のURLもそのまま使えます。

カレンダーは日曜始まりの月表示です。「期限のみ」は締切日に、「期間あり」は開始日から終了日まで両端を含む帯で配置します。週をまたぐ帯は週ごとに分割し、重なるタスクは段を分けます。「日時なし」は月に関係なくカレンダー下の一覧に表示します。未完了のタスクだけを対象とし、過去の期限も表示します。

前月・翌月・今日へ移動でき、日付を選ぶとその日のタスクを一覧で確認できます。日付は矢印キーで1日・1週間ずつ、Home / Endで週の両端へ移動できます。カレンダー画面の「＋」は「期限のみ」を選択し、選択日の23:59を締切日時に初期入力します。過去の日付には既存の日時検証を適用します。TODO画面の追加にはカレンダーの日付指定を持ち越しません。

月表示の帯からは既存の編集画面を開きます。選択日と期限なしの一覧はTODO画面と共通のカードを使い、詳細の開閉・完了チェック・進捗・編集・削除・ライン色を操作できます。カレンダーのカードでは並べ替えを行いません。完了の猶予中は取り消し用のチェック以外の操作を止め、完了確定後は両方の画面から消えます。

日付はTODO一覧と同じくブラウザーの現地時刻で扱います。表示月の前後の曜日を補い、月内にかかるタスクの件数を表示します。設定のカスタマイズ内に「カレンダー」を追加し、「休日」で色を変える曜日を複数選べます。初期値は日曜・土曜で、空の選択にも対応します。休日色は日付セルに反映し、曜日欄はすべて「曜日欄の背景」の色を優先します。「保存」でアカウントに確定します。`appearance.calendar_holidays` に0（日曜）〜6（土曜）の重複しない整数配列を保存します。

タスク固有の色は月表示の帯全体に反映し、帯の文字色は背景の明るさから選びます。帯の左右と日付セルの罫線との間は2pxに揃え、罫線の太さと週末の外端を考慮します。下の一覧では引き続きカード左端のラインに反映します。枠・フォント・影の既存設定にも従います。既存の設定JSONとタスクの色列を使うため、追加のDBマイグレーションは不要です。

日付計算は `src/public/assets/task-calendar.js`、描画は `calendar-view.js`、画面切り替えとタスク取得・編集は `app.js` が担当します。

### タスクの繰り返し

作成・編集画面の「繰り返し」をオンにすると詳細を表示します。毎月は標準カレンダーで選んだ日付の「日」、毎週は曜日、毎日は時刻で繰り返します。時刻はどの単位でも標準の時刻入力から指定でき、タイムゾーンは端末のものを保存します。毎月31日などが存在しない月は月末に合わせます。もう一度ボタンを押してオフにし、保存すると解除します。

完了確定時に、現在時刻と元の締切の両方より後になる次回分を1件だけ作ります。タイトル・内容・ライン色・繰り返し設定を引き継ぎ、進捗0%・未完了で保存します。元のタスクはアーカイブに残ります。初回が「日時なし」の場合、次回からは指定した繰り返し日時を締切に使います。期間タスクは期間の長さを保ち、次の開始日時も未来になるようにします。過去に未生成だった分はまとめて作りません。

完了と次回作成は同一トランザクションで行い、次回を保存できない場合は完了も確定しません。生成元の `repeat_source_id` を一意にし、履歴を復元して再完了しても次回分を重複させません。`repeat_type` を省略した旧形式の追加は繰り返しなし、旧形式の編集では保存済み設定を保持します。

設定メニュー（旧マイページ）の項目は「アーカイブ」「設定」「アカウント」の順です。アカウント画面ではログイン情報の確認とログアウトができます。ログアウトの下の「パスワード変更」から、現在のパスワードと新しいパスワードを入力して変更できます。新しいパスワードの欄はアカウント作成と同じ「パスワード」「パスワード（確認）」の2欄です。新しいパスワードは8文字以上・72バイト以内です。現在のパスワードが正しく、新しいパスワード2欄が一致し、現在のパスワードとは異なる場合だけハッシュを更新し、ログイン状態を維持します。同じパスワードへの変更は拒否し、ハッシュを保持します。変更画面の戻る矢印はアカウント画面へ戻ります。

ヘッダーの高さはTODO画面で63px、マイページ配下で76pxです。マイページ・設定・アカウントは、線画アイコン付きの行とグループ見出し・区切り線で表示します。設定詳細・パスワード変更・アーカイブも、カードで囲わず、共通の余白と区切り線で表示します。TODO画面のタイトルはヘッダーの「TODOリスト」にまとめています。戻るリンクはヘッダー内の矢印アイコンに統一しています。設定の詳細からは設定一覧へ、パスワード変更からはアカウント画面へ、アーカイブ・設定一覧・アカウントからはマイページへ戻ります。

残り時間は画面で1秒ごとに更新します。期間タスクは開始前・進行中、締切後は期限超過と超過時間を表示します。完了済み一覧では種類と日時を保持し、カウントダウンは表示しません。

ホームのチェックによる完了操作は2.5秒間の猶予後にAPIへ保存します。猶予中はタスクを不透明度50%で表示し、チェック解除で取り消せます。保存に成功すると200msでフェードアウトしながら高さを縮めます。OSの「動きを減らす」が有効な場合はアニメーションを省略します。猶予中は対象の進捗・編集・削除と一覧の並べ替えを止めます。画面内の移動では猶予を維持しますが、保存前の再読み込みやログアウトでは未確定の完了を取り消します。

進捗100%の保存はアプリ内の確認ポップアップを開きます。キャンセル・Escape・背景クリックで元の進捗へ戻り、「完了する」でAPIへ保存します。保存に成功したら猶予や消去アニメーションなしにホームから消します。通信失敗時はポップアップ内にエラーを表示し、再試行できます。

TODOの内容は511文字までです。追加・編集画面に上限を表示し、APIでも上限超過を拒否します。長いURLや空白のない文字列はTODO一覧・アーカイブで折り返し、内容欄は横方向にリサイズできないようにしています。

画面下部のポップアップは共通のエラー通知だけに使用します。追加・編集・削除・完了・復元・進捗更新・並べ替えの成功通知と、完了取り消し・アーカイブ読み込み中の案内は表示しません。エラー通知は下部メニューと追加ボタンに重ならない位置に置き、自動では消さず、閉じるボタン・画面移動・ログアウト時に閉じます。入力欄や設定画面に付随する案内は各画面内で表示します。

## 7. うまく動かない場合

コマンドの失敗時は先へ進まず、まず以下をUbuntuのプロジェクト直下で確認します。

```bash
pwd
git status --short --branch
docker context show
docker compose config --quiet
docker compose ps -a
docker compose logs --tail=100 php db node
```

ログを共有する前に、認証情報・メールアドレスなどを伏せてください。

| 症状 | 診断・対処 | 再確認 |
| --- | --- | --- |
| `docker` が見つからない・Serverへ接続できない | Docker Desktopを起動。Ubuntu向けWSL IntegrationとLinuxコンテナ設定を確認。WindowsとUbuntuで接続先が異ならないか確認 | Ubuntuの `docker info` |
| WSL導入に失敗する | OS要件、管理者権限、仮想化、再起動待ちを公式手順で確認。学校管理PCの場合は管理者へ依頼 | `wsl --list --verbose` |
| cloneで認証エラー・Repository not found | URLと共同開発者のGitHubアクセス権を確認。作者のSSH鍵を流用しない | `git ls-remote https://github.com/hasky2000/Custom_ToDo.git HEAD` |
| Composeの変数不足 | プロジェクト直下で実行しているか、`.env` の必須項目を確認。シェルに同名の変数があると優先されるので値を公開せず確認する | `docker compose config --quiet` |
| 8080が使用中 | WindowsのPowerShellで `Get-NetTCPConnection -LocalPort 8080 -State Listen`。他のアプリを勝手に停止せず、所有者が分かれば停止を相談。継続利用するならローカルのComposeポートを8081などへ変更し、以降のURLも更新する | `curl` とブラウザーで変更後URLへアクセス |
| `node` が終了する・tailwindcssが見つからない | `docker compose logs --tail=100 node` を確認。別OSで作ったnode_modulesを流用せずコンテナ内で `npm ci`。成功後 `docker compose up -d node` | `docker compose ps -a` |
| npmで `EACCES` | Ubuntuの `id`、プロジェクトとnode_modulesの所有者を確認。nodeサービスのユーザーはUID/GID 1000が標準。異なる場合は `docker compose run --rm --no-deps --user "$(id -u):$(id -g)" -e npm_config_cache=/tmp/npm-cache node npm ci` を使用し、監視用nodeサービスもローカルoverrideで同じUID/GIDに揃える。`chmod -R 777` は使わない | npm再実行、nodeログ |
| Bashで `$'\r'` や構文エラー | PowerShellへBash用コマンドを貼っていないか確認。`file tests/run.sh` でCRLFならLFに直す。新規取得はUbuntuのGitを使う | `bash -n tests/run.sh`、テスト再実行 |
| DBがunhealthy・APIが500 | db/phpのログ、`.env`、既存ボリュームの有無を確認。初期化失敗と認証失敗を区別する。既存DBに対して.envのパスワードだけを変更しない | `docker compose ps -a`、APIテスト |
| column / relation does not exist | 既存DBでは追加SQLが自動適用されない。次節で構造と不足SQLを調べる | 構造の再確認、APIテスト |
| 画面の色・フォントが崩れる | app.cssの存在、nodeログ、ブラウザーのConsole/NetworkでTailwind CDNとGoogle Fontsの通信を確認 | 再読み込み、画面確認 |
| CSS変更が反映されない | `node` の監視状態と `src/css/input.css` の編集内容を確認。WSLのホーム配下で作業し、必要なら監視を再起動 | nodeログ、生成CSS、ブラウザー |
| 設定を変えても保存されない | 「保存」ボタンを押したか、ログイン状態と `/api/colors.php` の応答、ブラウザーのConsoleを確認。「保存」で再試行 | 保存完了後に再読み込み |

### 既存DBの構造確認と追加SQL

通常の新規構築では不要です。既存環境の更新でSQL不足が疑われる場合だけ行います。

```bash
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\d users" -c "\d tasks" -c "\d user_colors"'
```

| SQL | 主な役割 |
| --- | --- |
| `001_schema.sql` | 基本テーブル |
| `002_progress_constraint.sql` | 進捗の初期値・必須・範囲制約 |
| `003_add_scheduled_at.sql` | 予定日時 |
| `004_add_users.sql` | 旧構造へのユーザーと所有者の追加 |
| `005_add_task_order_and_completed_at.sql` | 並び順、完了日時、既存値の補完 |
| `006_add_user_colors.sql` | 配色テーブル |
| `007_add_user_appearance.sql` | 表示設定のJSONB列と制約 |
| `008_add_task_schedule_types.sql` | 3種類のタスク、開始日時、種類と日時の整合性制約。従来の予定日時を締切として保持 |
| `009_add_task_background_color.sql` | タスク固有のライン色。保存項目名は `background_color`、`null` ならラインを表示しない |
| `010_add_task_recurrence.sql` | 毎月・毎週・毎日の設定、時刻・タイムゾーン、次回分の生成元と重複防止。既存タスクは繰り返しなし |

自動のマイグレーション履歴管理はありません。SQL本文と実DBを比較し、不足分と適用順を決めます。変更前には次のようにUbuntu内のGit管理外へバックアップします。

```bash
mkdir -p "$HOME/custom-todo-backups"
backup_file="$HOME/custom-todo-backups/before-migration-$(date +%Y%m%d-%H%M%S).sql"
(umask 077; docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB"' > "$backup_file")
test -s "$backup_file"
```

バックアップの終了コードとファイルサイズを確認してから適用します。例えば `user_colors` は存在し `appearance` 列だけがない場合：

```bash
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 --single-transaction' < database/init/007_add_user_appearance.sql
```

タスク種別の列がまだない既存DBでは、同様にバックアップしてから次を適用します。既存のタスクは、予定日時があれば「期限のみ」、なければ「日時なし」に移行します。

```bash
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 --single-transaction' < database/init/008_add_task_schedule_types.sql
```

全SQLを確認なしに一括適用しないでください。旧構造の所有者なしタスクは、新規登録時にそのユーザーへ紐付ける互換処理があります。既存データを扱う場合は対象を先に確認します。`docker compose down -v` はDBを消すため、通常の停止や復旧では使いません。

## 8. 日常の開発手順

**実行場所：Ubuntuのプロジェクト直下。**

| 作業 | コマンド・操作 |
| --- | --- |
| 再開 | Docker Desktopを起動後、`docker compose up -d` |
| 状態確認 | `docker compose ps -a` |
| 停止（DB保持） | `docker compose down` |
| PHPのログ | `docker compose logs --tail=100 php` |
| CSS監視のログ | `docker compose logs --tail=100 node` |
| CSSの編集 | `src/css/input.css` を編集。通常はnodeがapp.cssを再生成 |
| CSSを一度だけビルド | 監視との同時書き込みを避け `docker compose stop node` 後、`docker compose run --rm --no-deps node npm run build`。終わったら `docker compose up -d node` |
| PHP/JSの編集 | マウントされているため基本はブラウザー再読み込みで反映 |
| Dockerfileの変更 | `docker compose up -d --build` |

コード更新前は `git status --short --branch` を確認します。作業中の変更があればコミットなどで保持し、現在のブランチに応じて更新してください。未変更の `main` を更新する場合：

```bash
git pull --ff-only origin main
```

更新後は差分に応じて次を行います。

- `package-lock.json` 変更：nodeを停止し、コンテナで `npm ci` を実行して再起動する。
- `Dockerfile` 変更：再ビルドする。
- PHP / Node.jsのバージョン更新：次の手順でイメージを更新し、実バージョンを確認する。ホスト側の更新だけではコンテナに反映されない。
- SQL追加：既存DBの構造を確認し、7章に従って不足分を適用する。
- 機能変更：関連テストと画面を確認する。

```bash
docker compose pull node
docker compose build --pull php
docker compose up -d php node
docker compose exec -T php php -v
docker compose exec -T node node -v
```

2026年10月27日の更新ではPHP `8.4.27`、Node.js `22.23.4` を使用する。更新後は5.1節の4種類のテストを実行する。

変更を共有するときは `git diff` と `git status` を確認します。`.env`、node_modules、DBバックアップ、個人設定は含めません。`package-lock.json` と生成済み `src/public/assets/app.css` はGit管理対象です。検証だけでapp.cssが変わった場合は差分を確認し、自分の変更と区別してください。

## 9. 確認済み事項と残っている制約

2026年10月27日のバージョン更新時、作者のLinux / Docker環境でPHP `8.4.27`、Node.js `22.23.4` の稼働を確認しました。設定共有45件、タスク日時15件、API333項目、表示設定87項目のテストとPHPの構文確認が成功し、トップページはHTTP `200`、未ログインの `me.php` はHTTP `401` を返しました。ホスト側はPHP `8.5.12`、miseの既定Node.js `24.22.1` です。

2026年10月20日の調査時点：

| 項目 | 状態 |
| --- | --- |
| ホストNode.jsでの設定共有テスト | 16件成功 |
| PHPファイルの構文チェック | 成功（ホストPHP 8.5.11） |
| Dockerコンテナの稼働確認 | Dockerソケットへの権限不足により未確認 |
| Docker経由のAPI・表示設定テスト | 未確認 |
| Windows / WSL2での実機確認 | 未確認。共同開発者のPCで本資料に従って確認する |
| ブラウザーでの操作確認 | 今回の引き継ぎ調査では未実施 |

- この資料は開発環境向けです。公開サーバーの配備手順は含みません。
- TailwindのCDNスクリプトとGoogle Fontsを画面から読み込むため、完全なオフライン動作は前提としていません。

### AIの最終報告に含めること

```text
使用環境：Windows / WSL / Ubuntu / Docker / Composeのバージョン
作業場所：Ubuntu内のリポジトリパス
対象コード：ブランチとコミット
アクセス先：http://localhost:8080（変更した場合はそのURL）
サービス：php / db / nodeの状態、DBのhealthy判定
自動テスト：settings-sharing / task-schedule / task-completion / task-drag / task-colors / task-recurrence / password-change / recurrence / api / appearance の結果
画面：登録、TODO操作、並べ替え、完了・復元、設定保存、再ログインの結果
ローカルで変更した設定：秘密値を除いて記載
未完了・人間の操作待ち：なければ「なし」、あれば操作と再開手順
```

Windowsで確認できたら、この節の未確認項目を実測結果・日付に更新して共有してください。
