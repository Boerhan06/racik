import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error ESM server script in mcp/
import { handleRpcRequest, saveStore } from "../../mcp/racik-mcp-server.mjs";
import { getStarterAnswerTemplates } from "@/lib/answers";
import { createSampleProfile } from "@/lib/sample-data";

function createTempStorePath(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "racik-mcp-test-"));
  const filePath = path.join(dir, "racik-mcp-data.json");
  saveStore(filePath, {
    version: 1,
    profile: createSampleProfile(),
    answers: getStarterAnswerTemplates(),
    applications: [],
  });
  return filePath;
}

describe("Racik MCP Server (JSON-RPC 2.0)", () => {
  it("merespons initialize, tools/list, resources/list, dan prompts/list", () => {
    const dataPath = createTempStorePath();

    const init = handleRpcRequest({ id: 1, method: "initialize" }, dataPath);
    expect(init.result.serverInfo.name).toBe("racik-mcp");
    expect(init.result.capabilities.tools).toBeDefined();

    const tools = handleRpcRequest({ id: 2, method: "tools/list" }, dataPath);
    const toolNames = tools.result.tools.map((t: { name: string }) => t.name);
    expect(toolNames).toContain("get_master_profile");
    expect(toolNames).toContain("tailor_cv_for_jd");
    expect(toolNames).toContain("list_answer_templates");

    const resources = handleRpcRequest(
      { id: 3, method: "resources/list" },
      dataPath
    );
    expect(resources.result.resources.length).toBeGreaterThanOrEqual(4);

    const prompts = handleRpcRequest(
      { id: 4, method: "prompts/list" },
      dataPath
    );
    expect(prompts.result.prompts.length).toBeGreaterThanOrEqual(2);
  });

  it("menjalankan get_master_profile, tailor_cv_for_jd, list_answer_templates, dan add_profile_bullet", () => {
    const dataPath = createTempStorePath();

    const profRes = handleRpcRequest(
      {
        id: 10,
        method: "tools/call",
        params: { name: "get_master_profile", arguments: { format: "markdown" } },
      },
      dataPath
    );
    expect(profRes.result.content[0].text).toContain("Nadia Putri Pratama");

    const tailorRes = handleRpcRequest(
      {
        id: 11,
        method: "tools/call",
        params: {
          name: "tailor_cv_for_jd",
          arguments: {
            jd_text: "Dicari Frontend Engineer React TypeScript Vitest Tailwind",
            max_bullets: 2,
          },
        },
      },
      dataPath
    );
    expect(tailorRes.result.content[0].text).toContain("Skor kecocokan JD:");
    expect(tailorRes.result.content[0].text).toContain("TypeScript");

    const ansRes = handleRpcRequest(
      {
        id: 12,
        method: "tools/call",
        params: {
          name: "list_answer_templates",
          arguments: {
            company: "PT Contoh",
            role: "Frontend Engineer",
            top_skills: ["React", "TypeScript"],
          },
        },
      },
      dataPath
    );
    expect(ansRes.result.content[0].text).toContain("PT Contoh");
    expect(ansRes.result.content[0].text).toContain("React, TypeScript");

    const addRes = handleRpcRequest(
      {
        id: 13,
        method: "tools/call",
        params: {
          name: "add_profile_bullet",
          arguments: {
            section: "Sertifikasi",
            bullet_text: "AWS Certified Cloud Practitioner (2025)",
          },
        },
      },
      dataPath
    );
    expect(addRes.result.content[0].text).toContain("Sertifikasi");

    const readRes = handleRpcRequest(
      {
        id: 14,
        method: "resources/read",
        params: { uri: "racik://master-profile.md" },
      },
      dataPath
    );
    expect(readRes.result.contents[0].text).toContain(
      "AWS Certified Cloud Practitioner (2025)"
    );
  });
});
