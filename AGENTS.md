# Repository Guidelines

- 種別: 開発者向けガイド

## 構成と編集先

harness は開発用のスキルと subagent を配布する[プラグイン](docs/DESIGN.md)です。

| 変更する内容                   | 編集先                                                                           |
| ------------------------------ | -------------------------------------------------------------------------------- |
| スキルの手順と入出力           | `skills/<名前>/SKILL.md`。資料は同階層の `references/`、テンプレートは `assets/` |
| subagent の指示                | `agents/<名前>.md`。起動の形は `guidelines/core/orchestration.md` にあります |
| 共通の規約                     | `guidelines/core/`                                                               |
| プラグイン定義と OpenCode 連携 | `.claude-plugin/` と `opencode/harness.ts`                                       |

## 命名と書式

スキル名は `dev-impl` のように小文字とハイフンで書き、ディレクトリ名と `name` をそろえます。TypeScript とシェルのインデントは空白 2 個、Python は 4 個です。

スキル内の参照は `<HARNESS_ROOT>/guidelines/core/testing.md` のように書きます。`<HARNESS_ROOT>` は `SKILL.md` のあるディレクトリから 2 階層上の絶対パスです。subagent は名前で起動せず、`guidelines/core/orchestration.md`「ハーネスの subagent の起動」の形で依頼してください。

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

## 規則を直すとき

同じ種類の問題が繰り返したら、事例ごとの細則も検出の種類も足しません。問題の根にある原理を 1 つ決め、その原理を AI が新しい場面に自分で当てて判断できる形に、既存の規則を書き直します。事例ごとに細則を足すと、次の事例はまた規則の外で起き、規則だけが増えていくためです。

- 案を出す前に、これまでの事例に共通する原理を 1 文で書きます。案には、事例ごとの細則ではなく、その原理と置き場所を書きます
- 同じ種類の細則や事例の列挙が規則に既にあれば、原理に吸収して消します
- 例を添えるときは、原理をどう当てるかが分かるものだけにします

## コミットとプルリクエスト

動作が変わるかどうかでコミットを分けます。

```text
📝 docs: [STRUCTURAL] 実行例を追加する
🐛 fix: [BEHAVIORAL] 依存関係の循環を検出する
```

PR 本文には `Summary`、`Changes`、`Test Plan` を書きます。Issue を閉じる場合は冒頭に `Closes #N` を置いてください。設計段階では `Design-for: #N` を使います。
