import * as submissionsService from "./submissions.service.js";

// ---- Student ----

export async function create(req, res) {
  const submission = await submissionsService.createSubmission(req.user.id, req.validated.body);
  res.status(201).json({ data: submission });
}

export async function listMine(req, res) {
  const { items, meta } = await submissionsService.listMine(req.user.id, req.validated.query);
  res.json({ data: items, meta });
}

// ---- Admin (mounted under /api/admin) ----

export async function listForReview(req, res) {
  const { items, meta } = await submissionsService.listForReview(req.validated.query);
  res.json({ data: items, meta });
}

export async function approve(req, res) {
  const { params, body } = req.validated;
  const submission = await submissionsService.approveSubmission(req.user.id, params.id, body);
  res.json({ data: submission });
}

export async function reject(req, res) {
  const { params, body } = req.validated;
  const submission = await submissionsService.rejectSubmission(req.user.id, params.id, body);
  res.json({ data: submission });
}
