import * as employerService from "./employer.service.js";

export async function stats(req, res) {
  res.json({ data: await employerService.getStats(req.user.id) });
}

export async function listJobs(req, res) {
  res.json({ data: await employerService.listJobs(req.user.id, req.validated.query) });
}

export async function createJob(req, res) {
  res.status(201).json({ data: await employerService.createJob(req.user, req.validated.body) });
}

export async function updateJob(req, res) {
  const { params, body } = req.validated;
  res.json({ data: await employerService.updateJob(req.user.id, params.id, body) });
}

export async function closeJob(req, res) {
  res.json({ data: await employerService.closeJob(req.user.id, req.validated.params.id) });
}

export async function listApplications(req, res) {
  const { items, meta } = await employerService.listApplications(req.user.id, req.validated.query);
  res.json({ data: items, meta });
}

export async function reviewApplication(req, res) {
  const { params, body } = req.validated;
  res.json({ data: await employerService.reviewApplication(req.user.id, params.id, body.status) });
}