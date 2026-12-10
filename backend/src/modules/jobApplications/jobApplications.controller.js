import * as service from "./jobApplications.service.js";

export async function apply(req, res) {
  res.status(201).json({ data: await service.apply(req.user, req.validated.body) });
}

export async function listMine(req, res) {
  res.json({ data: await service.listMine(req.user.id) });
}

export async function withdraw(req, res) {
  await service.withdraw(req.user.id, req.validated.params.id);
  res.json({ data: { withdrawn: true } });
}