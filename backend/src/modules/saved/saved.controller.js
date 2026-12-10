import * as savedService from "./saved.service.js";

export async function list(req, res) {
  const { items, meta } = await savedService.listSaved(req.user.id, req.validated.query);
  res.json({ data: items, meta });
}

export async function save(req, res) {
  await savedService.saveOpportunity(req.user.id, req.validated.params.opportunityId);
  res.json({ data: { saved: true } });
}

export async function unsave(req, res) {
  await savedService.unsaveOpportunity(req.user.id, req.validated.params.opportunityId);
  res.json({ data: { saved: false } });
}
