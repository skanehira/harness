import { assertEquals } from "jsr:@std/assert@1";
import { join } from "jsr:@std/path@1";
import { createPlugin, parseMarkdown } from "./harness.ts";

async function makeHarness(): Promise<string> {
  const root = await Deno.makeTempDir();
  await Deno.mkdir(join(root, "skills", "dev-impl"), { recursive: true });
  await Deno.writeTextFile(
    join(root, "skills", "dev-impl", "SKILL.md"),
    "---\nname: dev-impl\ndescription: 実装ループ\nmodel: opus\n---\n\n# dev-impl\n\n本文\n",
  );
  await Deno.mkdir(join(root, "skills", "no-skill-file"));
  return root;
}

Deno.test("frontmatter と本文を分けて読む", () => {
  const md = parseMarkdown("---\nname: a\ndescription: \"x: y\"\n---\n\nbody\n");
  assertEquals(md.meta, { name: "a", description: "x: y" });
  assertEquals(md.body, "body\n");
});

Deno.test("折り返しのブロック (>-) の値を 1 行にまとめる", () => {
  const md = parseMarkdown("---\nname: a\ndescription: >-\n  一行目\n  二行目\nmodel: opus\n---\nbody\n");
  assertEquals(md.meta, { name: "a", description: "一行目 二行目", model: "opus" });
});

Deno.test("setup はハーネスのスキルを足す", async () => {
  const root = await makeHarness();
  const addedSkills: unknown[] = [];
  const plugin = createPlugin(root);
  await plugin.setup({
    skill: { transform: async (fn) => fn({ add: (s) => addedSkills.push(s) }) },
  });
  assertEquals(addedSkills, [{
    id: "dev-impl",
    name: "dev-impl",
    description: "実装ループ",
    path: join(root, "skills", "dev-impl", "SKILL.md"),
    content: "# dev-impl\n\n本文\n",
  }]);
});
