import { jsPDF } from "jspdf";
import { stamp, duration, net, sum } from "./model.mjs";
export function download(blob, file) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export function report(visits, month, de) {
  const rows = visits.filter((v) => stamp(v.start).startsWith(month)).reverse();
  return {
    ids: rows.map((v) => v.id),
    head: (de
      ? "Datum Tag Arbeitsort Beginn Ende Pause Stunden"
      : "Dátum Nap Munkahely Kezdés Befejezés Szünet Óra"
    ).split(" "),
    body: rows.map((v) => [
      stamp(v.start).slice(0, 10),
      new Date(v.start).toLocaleDateString(de ? "de-AT" : "hu-HU", {
        weekday: "short",
      }),
      v.place,
      stamp(v.start).slice(11),
      stamp(v.end).slice(11),
      duration(sum(v.breaks, v.end)),
      duration(net(v)),
    ]),
    total:
      (de ? "Gesamt" : "Összesen") +
      " · " +
      duration(
        rows.reduce((s, v) => s + net(v), 0),
        true,
      ),
  };
}
async function documentWithFont() {
  let doc = new jsPDF(),
    bytes = new Uint8Array(await (await fetch("./font.ttf")).arrayBuffer());
  doc.addFileToVFS(
    "font.ttf",
    btoa(Array.from(bytes, (x) => String.fromCharCode(x)).join("")),
  );
  doc.addFont("font.ttf", "Open", "normal");
  doc.setFont("Open");
  return doc;
}
export async function pdf(rows, month, l) {
  const doc = await documentWithFont();
  const x = [12, 39, 55, 115, 137, 159, 180];
  let y;
  function header() {
    doc
      .setTextColor("#493197")
      .setFontSize(18)
      .text(
        (l === "HU" ? "Jelenléti ív" : "Stundenzettel") + "    " + month,
        12,
        20,
      );
    doc.setFontSize(9).setFillColor("#eeeaff").rect(10, 27, 190, 10, "F");
    rows.head.forEach((s, i) => doc.text(s, x[i], 33));
    doc.setTextColor("#252137");
    y = 44;
  }
  header();
  for (let row of rows.body) {
    let lines = doc.splitTextToSize(row[2], 56);
    lines.forEach((line, j) => {
      if (y > 278) {
        doc.addPage();
        header();
      }
      if (!j)
        row.forEach((s, i) => {
          if (i !== 2) doc.text(s, x[i], y);
        });
      doc.text(line, x[2], y);
      y += 5;
    });
    doc.setDrawColor("#dedbea").line(10, y, 200, y);
    y += 6;
  }
  if (y > 277) {
    doc.addPage();
    header();
  }
  doc.setFontSize(12).text(rows.total, 12, y + 4);
  download(doc.output("blob"), month + "-" + l + ".pdf");
}

export async function sheet(title, groups, filename) {
  const doc = await documentWithFont();
  let y,
    page = 0;
  function header() {
    if (page) doc.addPage();
    page++;
    doc.setFillColor("#f0edff").roundedRect(14, 14, 182, 23, 3, 3, "F");
    doc.setTextColor("#5437bc").setFontSize(18).text(title, 20, 28);
    doc
      .setFontSize(10)
      .text("Ragyogó   /   " + page, 190, 28, { align: "right" });
    y = 49;
  }
  header();
  for (const { heading, lines } of groups) {
    if (y > 262) header();
    doc.setFontSize(13);
    for (const line of doc.splitTextToSize(heading, 174)) {
      if (y > 273) header();
      doc.setFontSize(13).setTextColor("#5533ae").text(line, 17, y);
      y += 7;
    }
    doc.setFontSize(11);
    for (const text of lines) {
      for (const [i, line] of doc.splitTextToSize(text, 165).entries()) {
        if (y > 279) header();
        if (i === 0) doc.setFillColor("#9074dc").circle(19, y - 1.3, 0.75, "F");
        doc.setTextColor("#28233e").setFontSize(11).text(line, 24, y);
        y += 6;
      }
      y += 1;
    }
    doc.setDrawColor("#e5e1ef").line(17, y, 193, y);
    y += 10;
  }
  download(doc.output("blob"), filename + ".pdf");
}
