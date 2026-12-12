# Repository Guidelines

- 種別: 開発者向けガイド

## 構成と編集先

harness は開発用のスキルと subagent を配布する[プラグイン](docs/DESIGN.md)です。

| 変更する内容                   | 編集先                                                                           |
| ------------------------------ | -------------------------------------------------------------------------------- |
| スキルの手順と入出力           | `skills/<名前>/SKILL.md`。資料は同階層の `references/`、テンプレートは `assets/` |
| subagent の指示                | `agents/<名前>.md`。Codex 用の TOML は `scripts/sync-subagents.ts` で生成します  |
| 共通の規約                     | `guidelines/core/`                                                               |
| プラグイン定義と OpenCode 連携 | `.claude-plugin/` と `opencode/harness.ts`                                       |

## 命名と書式

スキル名は `dev-impl` のように小文字とハイフンで書き、ディレクトリ名と `name` をそろえます。TypeScript とシェルのインデントは空白 2 個、Python は 4 個です。

スキル内の参照は `<HARNESS_ROOT>/guidelines/core/testing.md` のように書きます。`<HARNESS_ROOT>` は `SKILL.md` のあるディレクトリから 2 階層上の絶対パスです。subagent への依頼は `HARNESS_ROOT=<絶対パス>` の行で始めてください。

## ローカル実行と文書の検査

リポジトリ直下で `claude --plugin-dir "$PWD"` を実行すれば、ビルドなしで試せます。文書の重複や長文は `doc_check.py`、日本語の表現は `yomiyasu_lint.py` で確認してください。

```sh
python3 skills/workflow-doc-write/scripts/doc_check.py AGENTS.md
python3 skills/yomiyasu/scripts/yomiyasu_lint.py AGENTS.md
```

## テスト

まず、変更前の実装で失敗するテストを書きます。`test_levels_cycle_exits_3` のように、対象・条件・期待結果を名前に含めてください。

Deno の `*_test.ts`、Python の `unittest`、シェルの `*_test.sh` はリポジトリ直下から実行します。カバレッジ率の下限はありません。

```sh
deno test --allow-read --allow-write --allow-run scripts/ opencode/
(cd skills/utility-harness-measure/scripts && python3 -B -m unittest measure_test)
(cd skills/workflow-doc-write/scripts && python3 -B -m unittest doc_check_test)
(for t in skills/*/scripts/tests/*_test.sh; do sh "$t" || exit 1; done)
```

## コミットとプルリクエスト

動作が変わるかどうかでコミットを分けます。

```text
📝 docs: [STRUCTURAL] 実行例を追加する
🐛 fix: [BEHAVIORAL] 依存関係の循環を検出する
```

PR 本文には `Summary`、`Changes`、`Test Plan` を書きます。Issue を閉じる場合は冒頭に `Closes #N` を置いてください。設計段階では `Design-for: #N` を使います。
