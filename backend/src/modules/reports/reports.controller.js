import * as reportsService from "./reports.service.js";

export async function create(req, res) {
  const report = await reportsService.createReport(req.user.id, req.validated.body);
  res.status(201).json({ data: report });
}

// ---- Admin (mounted under /api/admin) ----

export async function list(req, res) {
  const { items, meta } = await reportsService.listReports(req.validated.query);
  res.json({ data: items, meta });
}

export async function resolve(req, res) {
  const { params, body } = req.validated;
  const report = await reportsService.resolveReport(params.id, body);
  res.json({ data: report });
}
