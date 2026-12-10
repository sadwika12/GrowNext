import * as applicationsService from "./applications.service.js";

export async function list(req, res) {
  const applications = await applicationsService.listApplications(req.user.id, req.validated.query);
  res.json({ data: applications });
}

export async function create(req, res) {
  const application = await applicationsService.createApplication(req.user.id, req.validated.body);
  res.status(201).json({ data: application });
}

export async function update(req, res) {
  const { params, body } = req.validated;
  const application = await applicationsService.updateApplication(req.user.id, params.id, body);
  res.json({ data: application });
}

export async function remove(req, res) {
  await applicationsService.deleteApplication(req.user.id, req.validated.params.id);
  res.json({ data: { deleted: true } });
}
