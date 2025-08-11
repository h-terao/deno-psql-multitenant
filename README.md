# deno-psql-multitenant

PostgreSQL + Drizzle ORM でスキーマレベルで隔離されたマルチテナントを実装するサンプル

## 特徴

- スキーマレベルでのデータ隔離を実現したマルチテナント
    - 各テナントは共通の構造を持つが、データはスキーマごとに分離
    - ヘッダーに指定したテナント ID (X-Tenant-Id) に応じて、動的にアクセス可能なスキーマを切り替え
- Drizzle によるマイグレーションへの対応

## 使い方

Docker または Podman を使用して、簡単にサンプルを実行できます。

```bash
$ docker compose up --build  # For docker user
$ podman compose up --build  # For podman user
```

Deno の実行環境が用意されていれば、`scripts/sample.ts` を実行して動作確認が可能です。

```bash
$ deno run scripts/sample.ts
```

マイグレーションを試したい場合は、`src/schema.ts` を編集したうえで、以下のコマンドを実行してください。

```bash
$ deno task migrate
```

## 技術スタック

- TypeScript on Deno
- PostgreSQL
- Drizzle ORM
- Hono
