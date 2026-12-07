// Unit tests for the report status helpers used by mis-reportes.html.
// Run with: npm test   (uses Node's built-in test runner, no dependencies)

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
    ESTADOS_REPORTE,
    getStatusClass,
    getStatusFilterValue
} from "../public/estado-reporte.js";

const misReportesHtml = readFileSync(
    new URL("../public/mis-reportes.html", import.meta.url),
    "utf8"
);


test("getStatusClass maps each known status to its badge class", () => {
    assert.equal(getStatusClass("Pendiente"), "pending");
    assert.equal(getStatusClass("En atención"), "atencion");
    assert.equal(getStatusClass("Resuelto"), "resuelto");
});

test("getStatusClass falls back to the pending badge for unknown statuses", () => {
    assert.equal(getStatusClass("Cancelado"), "pending");
    assert.equal(getStatusClass("en atención"), "pending");
    assert.equal(getStatusClass(""), "pending");
});

test("getStatusFilterValue maps each known status to its filter option value", () => {
    assert.equal(getStatusFilterValue("Pendiente"), "pendiente");
    assert.equal(getStatusFilterValue("En atención"), "atencion");
    assert.equal(getStatusFilterValue("Resuelto"), "resuelto");
});

test("getStatusFilterValue keeps the previous lowercase comparison for unknown statuses", () => {
    assert.equal(getStatusFilterValue("Cancelado"), "cancelado");
    assert.equal(getStatusFilterValue("RESUELTO"), "resuelto");
});

test("every known status has a matching option in the #myStatusFilter select", () => {
    const select = misReportesHtml.match(/<select id="myStatusFilter">([\s\S]*?)<\/select>/);
    assert.ok(select, "#myStatusFilter not found in mis-reportes.html");

    const optionValues = [...select[1].matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]);

    for (const estado of ESTADOS_REPORTE) {
        assert.ok(
            optionValues.includes(getStatusFilterValue(estado)),
            `no <option value="${getStatusFilterValue(estado)}"> for status "${estado}"`
        );
    }

    // And every option (except "all") selects at least one known status
    for (const value of optionValues.filter((v) => v !== "all")) {
        assert.ok(
            ESTADOS_REPORTE.some((estado) => getStatusFilterValue(estado) === value),
            `option "${value}" does not match any known status`
        );
    }
});

test("every badge class has a .table-status style in mis-reportes.html", () => {
    for (const estado of ESTADOS_REPORTE) {
        const clase = getStatusClass(estado);
        assert.match(
            misReportesHtml,
            new RegExp(`\\.table-status\\.${clase}\\s*\\{`),
            `missing .table-status.${clase} style for status "${estado}"`
        );
    }
});
