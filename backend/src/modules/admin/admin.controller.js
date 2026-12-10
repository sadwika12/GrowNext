import * as adminService from "./admin.service.js";

export async function stats(req, res) {
  res.json({ data: await adminService.getStats() });
}

export async function listOpportunities(req, res) {
  const { items, meta } = await adminService.listAllOpportunities(req.user.id, req.validated.query);
  res.json({ data: items, meta });
}

export async function listUsers(req, res) {
  const { items, meta } = await adminService.listUsers(req.validated.query);
  res.json({ data: items, meta });
}

export async function changeRole(req, res) {
  const { params, body } = req.validated;
  const user = await adminService.changeUserRole(req.user.id, params.id, body.role);
  res.json({ data: { user } });
}
