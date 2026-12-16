# harness の設計

- 種別: 設計方針書
- 読み手: このリポジトリへハーネスを移す人と、移したあとにハーネスを直す人 (開発者と sukuna の AI)。何をどこに置き、各ランタイムにどう配るかを知るために読む

## 目的

開発の流れに使うスキル・subagent・規約を、このリポジトリに集める。Claude Code のプラグインとして Claude Code・Codex・OpenCode・deepseek-harness に配る。sukuna はこのリポジトリを 1 つのプロジェクトとして登録する。sukuna の AI は、実行の結果をもとにハーネスを直す PR を出す。

決定: ハーネスは dotfiles から外し、専用のリポジトリ `skanehira/harness` に置いて公開する
理由: dotfiles のハーネスは symlink で即座に反映されるので、実行ごとに版を固定できず、変更の前後を比べられない。プラグインにすれば、sukuna は版を指定して読み込める。dotfiles には個人の設定も混ざっていて、ほかの利用者に配れない
採らなかった案: sukuna のリポジトリに入れる (sukuna が特定のハーネスに結び付き、ハーネスとアプリの変更・CI・リリースが混ざる)

## 名前

リポジトリ・プラグイン・marketplace の名前は、どれも `harness` にする。

| 使う場所 | 書き方 |
| --- | --- |
| Claude Code と Codex でのスキルの名前 | `harness:<スキル名>` (例: Claude Code で `/harness:dev-impl`) |
| `enabledPlugins` のキー | `harness@harness` |
| GitHub のリポジトリ | `skanehira/harness` |

## 置くもの

開発の流れが閉じる範囲だけを置く。個人用の設定とスキルは dotfiles に残す。

| 種類 | 置くもの |
| --- | --- |
| スキル (15 本) | dev-spec、dev-feat-spec、dev-triage、dev-impl、dev-impl-quick、workflow-commit、workflow-create-pr、workflow-review、workflow-debate、workflow-design-notes、workflow-doc-write、utility-doc-audit、yomiyasu、utility-harness-measure、utility-session-profile |
| subagent (3 本) | dev-impl-implementer、review-impl、tech-investigation |
| 規約 | `guidelines/core/` の tdd・implementation・verification・design・testing・commit・investigation・orchestration (スキルが使う部分) と `references/`、質問の形式 (`questions.md`)、`guidelines/backend/` の go・rust、`guidelines/frontend/react/` |
| scripts | `check-ac-coverage.ts`、`mutate-check.ts` と各テスト |
| 文書 | `README.md` (規模ごとの入口の案内)、`LICENSE-yomiyasu` |

dotfiles に残すもの: 個人用のスキル 36 本、fix-lsp-warnings、`guidelines/infra/`、hooks、`knowledge-profile.md`、statusline、各ランタイムの設定、グローバルの指示。

### 常に読み込んでいた規約の振り分け

グローバルの指示が常に読み込んでいた 3 本は、中身ごとに置き場所を分ける。

| 元のファイル | このリポジトリ | dotfiles |
| --- | --- | --- |
| documentation.md | 全体を `skills/workflow-doc-write/references/documentation.md` に置く | 「文書を書く前に workflow-doc-write を使う」の 1 行だけ |
| orchestration.md | スキルが使う部分 (モデルの割り当てと委譲の判断) を `guidelines/core/orchestration.md` に置く | ファイルを個人の設定として残す |
| collaboration.md | 質問の形式を `guidelines/core/questions.md` に置く。完了報告の 4 点は dev-impl-quick の本文に書く | 委任の受け方・報告の粒度・企画提案の姿勢を残す |

決定: グローバルの指示から「実装の前に tdd などを読む」と「調査の前に investigation を読む」を消す
理由: 実装は dev-spec・dev-impl・dev-impl-quick で行い、それぞれが規約を自分で読む。investigation は、調査報告の型 (`guidelines/core/references/doc-formats/investigation-report.md`) と同じ場所に置く。プラグインの置き場所は版ごとに変わるので、グローバルの指示から絶対パスで読めない

dotfiles に残す demo-site-builder と llm-feature-design は、開発者の手元の clone (`~/dev/github.com/skanehira/harness`) の規約を読む。dotfiles は開発者専用なので、clone の置き場所が決まっている。

## ディレクトリ構成

Claude Code のプラグインの形式を正本にする。

```text
harness/
├── .claude-plugin/
│   ├── plugin.json        # name: harness、version
│   └── marketplace.json   # name: harness。plugins に harness を 1 件載せる
├── skills/<スキル名>/SKILL.md
├── agents/<subagent 名>.md
├── guidelines/
│   ├── core/
│   ├── backend/
│   └── frontend/
├── scripts/
├── opencode/harness.ts    # OpenCode に skills を登録するプラグイン
├── docs/DESIGN.md
├── README.md
└── LICENSE-yomiyasu
```

hooks はこのリポジトリに置かない。今のハーネスの hooks は個人用の 2 本だけだからである。

## ランタイムへの配り方

決定: このリポジトリの形式を 1 つにし、足りない部分だけを各ランタイムに合わせる
理由: Codex は Claude 形式の `marketplace.json` をそのまま読む。ランタイムごとにビルドすると、ビルドと検査がランタイムの数だけ要る
採らなかった案: ランタイムごとに別のプラグインを出力する

| ランタイム | skills | 入れ方 |
| --- | --- | --- |
| Claude Code | プラグインのまま | `claude plugin marketplace add` に clone のパスか `skanehira/harness` を渡し、`harness` を入れる |
| Codex | プラグインのまま | `codex plugin marketplace add` と `codex plugin add` |
| OpenCode | `opencode/harness.ts` が登録する | `opencode/harness.ts` を OpenCode のプラグインに加える |
| deepseek-harness | 設定の `customSkillDirs` に clone の `skills/` を書く | 設定だけで済む |
| sukuna | 実行ごとに Agent SDK の `plugins` で clone のパスを渡す | 「sukuna での読み込み」の節 |

subagent は、どのランタイムにも登録しない。スキルが汎用の子エージェントに `<HARNESS_ROOT>/agents/<名前>.md` を読ませて起動する (「subagent の起動」)。

## ファイルの参照

決定: スキル・subagent・規約から同じリポジトリのファイルを読むとき、スクリプトを実行するときは、`<HARNESS_ROOT>/<このリポジトリの中のパス>` で書く。`<HARNESS_ROOT>` はこのリポジトリの絶対パスである
理由: プラグインの置き場所はランタイムと版ごとに変わる。1 つの書き方にそろえると、読む側がスキルでも subagent でも規約でも、同じように絶対パスに直せる。コード例に相対パスを書くと、プロジェクトの作業ディレクトリでそのまま実行されてしまう
採らなかった案: `${CLAUDE_PLUGIN_ROOT}` を使う (Claude Code の変数なので、ほかのランタイムでは展開されない)。参照する側のファイルからの相対パス (subagent は自分の定義ファイルの置き場所を受け取らないので、直せない)

`<HARNESS_ROOT>` の値は、読む側によって次のように決まる。

| 読む側 | `<HARNESS_ROOT>` の決め方 |
| --- | --- |
| スキル | 起動したときに渡される SKILL.md のディレクトリの 2 つ上。各 SKILL.md の冒頭にこの決め方を書く |
| subagent | 起動したスキルが、依頼の本文の先頭に `HARNESS_ROOT=<絶対パス>` の行と、定義ファイルを Read させる行を入れる (「subagent の起動」)。各 subagent の定義の冒頭に、`HARNESS_ROOT=` の行を読むことと、無ければ止まることを書く |
| 規約 | 規約を読んだスキルか subagent が持っている値を使う |

例: dev-impl が commit の規約を読むときは `<HARNESS_ROOT>/guidelines/core/commit.md` と書く。dev-impl-implementer の起動の依頼は `HARNESS_ROOT=<絶対パス>` の行から始める。

スクリプトは、作業ディレクトリに頼らない。スキルから実行するときの作業ディレクトリは、ランタイムによってプロジェクトのディレクトリにもスキルのディレクトリにもなる。スクリプトが読み書きする場所は、引数で受け取る。

スキルを名前で起動するときは、`dev-impl` や `workflow-create-pr` のように接頭辞の無い名前で書く。Claude Code と Codex は、この名前をプラグインの名前の付いた `harness:workflow-create-pr` に読み替えて起動する。OpenCode は、接頭辞の無い名前のまま起動する。subagent は名前で起動しない (「subagent の起動」)。

## subagent の起動

決定: スキルはハーネスの subagent を名前で起動しない。汎用の子エージェントを起動し、依頼の先頭で `<HARNESS_ROOT>/agents/<名前>.md` を Read させ、その定義に従わせる。どのランタイムでも同じ形にする。依頼の書き方の正本は `guidelines/core/orchestration.md`「ハーネスの subagent の起動」にある
理由: `harness:review-impl` のような名前はプラグインの名前に依存するので、fork や別の版で名前が変わると起動できない。deepseek-harness は `agents/*.md` を読み込む仕組みを持たない。定義ファイルを読ませる形なら、スキルが知っている `<HARNESS_ROOT>` だけで、どのランタイムでもどの版でも同じ定義で動く
採らなかった案: sukuna が deepseek-harness で動かすときだけ、追加の指示で子に定義ファイルを読ませる (ランタイムごとに規約が分かれ、ハーネスだけで完結しない)。名前で起動し、各ランタイムの形に定義を変換して配る (fork で名前が変わると起動できず、deepseek-harness では使えない)

この形では、定義ファイルの frontmatter の `model` と `tools` は使われない。モデルは起動する側が明示する。使ってよい操作は各定義の本文に書き、dev-impl-implementer が子 subagent を起動しないことも本文の制約だけで守る。frontmatter は Claude Code のプラグインとしての形を保つために残す。Claude Code は `agents/` の定義を名前付きで登録するが、スキルはその名前を使わない。

このリポジトリは、Codex 向けの TOML を生成せず、OpenCode に subagent を登録しない。名前で起動しないので、登録しても使うスキルが無いためである。

## 版

決定: 版は `.claude-plugin/plugin.json` の `version` で表し、開発者が定期的に上げる。確かめ済みの版を示す `stable` のようなタグは作らない
理由: 読む側は、それぞれ自分でこのリポジトリを更新し、`version` を見てどの版になったかを確かめる。確かめ済みの版を示すタグを保つ手間をかけない
採らなかった案: merge のたびに version を上げ、確かめ済みの版に `stable` のタグを付け替える

ハーネスの変更は、PR を出して merge するだけにする。

sukuna は、`plugin.json` の `version` が変わったコミットを版の一覧として使う。そのため `plugin.json` は `.claude-plugin/plugin.json` から動かさない。

同じ端末でも、ランタイムごとに読む版がずれることがある。読む版は次のとおり決まる。

| ランタイム | スキル |
| --- | --- |
| Claude Code | GitHub から取り込んだプラグインの版 |
| Codex | プラグインとして入れたときのキャッシュの版 |
| OpenCode | clone の作業ツリーの版 |
| deepseek-harness | clone の作業ツリーの版 |
| sukuna | 実行ごとに渡す clone の版 |

subagent は定義を、起動したスキルと同じ `<HARNESS_ROOT>` から読む。そのため定義の版は、スキルの版と同じになる。

## 改善を書き込む先

決定: ハーネスを直す PR は、利用者ごとのリポジトリに出す。開発者は `skanehira/harness` をそのまま sukuna に登録し、ほかの利用者は fork か手元の clone を登録する
理由: ほかの利用者は `skanehira/harness` に push できない。開発者もほかの利用者と同じく、sukuna にプロジェクトとして登録して使う
採らなかった案: 上流のスキルは書き換えず、利用者の追記ファイルにだけ改善を書く (改善が追記に限られ、規則を消す・まとめる改善ができない)

ほかの利用者は、上流の更新を自分のリポジトリの issue として取り込む。汎用の改善は、利用者が選んで上流へ PR を出せる。

## sukuna での読み込み

sukuna は、設定したこのリポジトリを起動時に clone し、そのパスを Agent SDK の `plugins` で渡す。

- 端末用に入れたプラグインも、ユーザー設定から読み込まれる。同じスキルが 2 つ見えるのを防ぐため、sukuna は実行ごとに Agent SDK の `settings` で `enabledPlugins` の `harness@harness` を `false` にする。`plugins` で渡したプラグインと、入れたプラグインの名前が同じときは、渡した方だけが読み込まれる。`enabledPlugins` の指定は、名前が違う版を入れていたときの備えである
- `settingSources` からユーザー設定は外さない。外すと、ユーザーの CLAUDE.md とほかの設定も読まれなくなる
- 版を戻すときは、選んだ版のコミットを読み取り専用の作業ツリーに展開して渡す。戻す画面と記録の仕方は sukuna の設計書に書く

## 移行の順

1. 「置くもの」をこのリポジトリに移し、参照を「ファイルの参照」の書き方に直す
2. `.claude-plugin/`、`opencode/harness.ts` を作る
3. dotfiles の `agents/` から移したファイルを消し、`~/.agents/skills/` に張った移したスキルの個別の symlink を外し、各ランタイムにプラグインを入れる。`~/.claude/skills` などのディレクトリごとの symlink は残す。dotfiles に残すスキルと規約がその先にあるためである。同じスキルが 2 つ見えないよう、消すのとプラグインを入れるのは同じ変更で行う
4. dotfiles のグローバルの指示、Codex と OpenCode の binding、fullstack-app-builder、demo-site-builder、llm-feature-design を書き換える
5. sukuna の段階の AI の指示から、スキルの絶対パスを外す。この作業は、中止した sukuna の #77 を作り直して行う

## 依存

- deno: `scripts/` の TypeScript を動かす。dev-spec が `check-ac-coverage.ts` を、dev-impl-implementer と review-impl が `mutate-check.ts` を使う
- python3: workflow-doc-write の検査と yomiyasu のリンターが使う

## 用語・成果物一覧

| 用語・成果物 | 定義 | 作る者 | 使う者 |
| --- | --- | --- | --- |
| ハーネス | エージェントの振る舞いを決めるスキル・subagent・規約の一式 | 開発者、sukuna の AI | 4 つのランタイムと sukuna |
| 上流 | `skanehira/harness` | 開発者 | ほかの利用者 (fork の元) |
| `plugin.json` の `version` | ハーネスの版 | 開発者が定期的に上げる | 端末の利用者、sukuna の版の一覧 |
| `opencode/harness.ts` | OpenCode に skills を登録するプラグイン | このリポジトリ | OpenCode |
| `<HARNESS_ROOT>` | スキル・subagent・規約の中のパスの起点になる、このリポジトリの絶対パス。subagent には依頼の本文の `HARNESS_ROOT=` の行で渡す | スキル (自分の置き場所から求める) | スキル・subagent・規約を読むエージェント |
| `guidelines/core/questions.md` | 判断を求めるときの質問の形式 | collaboration.md から移す | dev-impl、dev-feat-spec、dev-triage、utility-harness-measure |

## 未解決の論点

なし。

## 依拠する外部事実

| 事実 | 確認元 | 確認日 |
| --- | --- | --- |
| Claude Code のプラグインは skills・agents・hooks・MCP などを持てるが、CLAUDE.md と permission は持てない | Claude Code の公式ドキュメント「plugins/manifest-reference」 | 2026-12-08 |
| Claude Code はローカルのディレクトリを marketplace にでき、git のリポジトリならコミットから版を決める (`version` があればそれを使う) | 同「plugins/install」「plugins/loading」 | 2026-12-09 |
| Agent SDK は `plugins: [{ type: "local", path }]` で実行ごとにプラグインを渡せる。`settings` の値は flag の層に入り、単一の値はユーザー設定より優先される | 同「agent-sdk/plugins」「agent-sdk/typescript」「agent-sdk/configuration」 | 2026-12-09 |
| Codex は `.claude-plugin/marketplace.json` を読み、プラグインに skills・MCP・apps・hooks を持てる。subagent の項目は無い | openai/codex のソース (`core-plugins/src/marketplace.rs`、`manifest.rs`) | 2026-12-08 |
| OpenCode のプラグインは `ctx.skill.transform` で skills を足せる | anomalyco/opencode のドキュメント「build/plugins/server」 | 2026-12-08 |
| deepseek-harness は `~/.agents/skills`、プロジェクトの `.agents/skills`、`customSkillDirs` の `SKILL.md` を読む。`.claude/agents/*.md` を読み込む仕組みは見つからなかった | deepseek-harness の `packages/skill/skill-filesystem/README.md` と `packages/` の検索 | 2026-12-09 |
| スキルの置き場所からの相対パス (このリポジトリでは `<HARNESS_ROOT>`) で、規約を読み、スクリプトを実行できる。Claude Code はプラグイン (`--plugin-dir`) で、Codex・OpenCode・deepseek-harness はプロジェクトの `.agents/skills/` で確かめた | `/tmp` に作った PoC のスキルを `claude -p`・`codex exec`・`opencode run`・deepseek-harness の headless (DGX Spark の DeepSeek-V4.1-Flash-1017) で起動 | 2026-12-09 |
| deepseek-harness は、スキルを読み込むときに「Base directory for this skill: <スキルのディレクトリ>」と、相対パスをそこから解決する指示をモデルに渡す | 同上の実行の `skill` のツールの結果 | 2026-12-09 |
| subagent は自分の定義ファイルの置き場所を受け取らない (Claude Code)。スキルから `HARNESS_ROOT` を渡せば、Claude Code・Codex (`~/.codex/agents/` の TOML)・OpenCode (`.opencode/agents/`) の subagent が規約を読み、スクリプトを実行できる | 同上 | 2026-12-09 |
| 接頭辞の無い名前で書いた subagent を、Claude Code は `<プラグイン名>:<名前>` で、Codex と OpenCode は名前のまま起動した | 同上 | 2026-12-09 |
| スキルから実行したスクリプトの作業ディレクトリは、Claude Code・Codex・deepseek-harness ではプロジェクトのディレクトリ、OpenCode ではスキルのディレクトリだった | 同上 | 2026-12-09 |
| Agent SDK の `settings` で `enabledPlugins` の 1 キーを `false` にすると、そのプラグインは読み込まれない。`plugins` で同じ名前のプラグインを渡すと、無効にしなくても渡した方だけが読み込まれる | Agent SDK 0.3.332 の `query()` の init のメッセージの `plugins` | 2026-12-09 |
| Codex はプラグインを `~/.codex/plugins/cache/<marketplace>/<プラグイン>/<version>/` にディレクトリごと写し、スキルを `<プラグイン名>:<スキル名>` の名前で並べる。写した先でも `<HARNESS_ROOT>` で規約とスクリプトに届いた | PoC のプラグインを `codex plugin marketplace add <ローカルのパス>` と `codex plugin add` で入れて `codex exec` で起動 | 2026-12-09 |
| OpenCode に `opencode/harness.ts` で登録したスキルが動き、`<HARNESS_ROOT>` で規約とスクリプトに届いた | PoC のプラグインをプロジェクトの `.opencode/plugins/` から読み込ませて `opencode run` で起動 | 2026-12-09 |
| `version` を上げないまま merge したコミットを、端末のプラグインの更新が取り込むか | Claude Code の公式ドキュメント「plugins/loading」は、`version` があればそれを版にすると書く。取り込みの挙動は書かれていない | 未確認 |
| Claude Code の `general-purpose` のサブエージェントに `agents/<名前>.md` を Read させると、定義の本文どおりに振る舞う | 実際の起動 | 未確認 |
| Codex・OpenCode・deepseek-harness に、スキルから起動できる汎用の子エージェントがあり、定義ファイルを Read して従える | 各ランタイムのドキュメントと実際の起動 | 未確認 |
