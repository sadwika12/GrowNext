import * as opportunitiesService from "./opportunities.service.js";

export async function list(req, res) {
  const { items, meta } = await opportunitiesService.listPublished(req.user.id, req.validated.query);
  res.json({ data: items, meta });
}

export async function getOne(req, res) {
  const opportunity = await opportunitiesService.getPublishedById(req.user.id, req.validated.params.id);
  res.json({ data: opportunity });
}

export async function create(req, res) {
  const opportunity = await opportunitiesService.createOpportunity(req.user.id, req.validated.body);
  res.status(201).json({ data: opportunity });
}

export async function update(req, res) {
  const { params, body } = req.validated;
  const opportunity = await opportunitiesService.updateOpportunity(req.user.id, params.id, body);
  res.json({ data: opportunity });
}

export async function archive(req, res) {
  const result = await opportunitiesService.archiveOpportunity(req.validated.params.id);
  res.json({ data: result });
}
