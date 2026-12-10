import * as profileService from "./profile.service.js";

export async function get(req, res) {
  res.json({ data: await profileService.getProfile(req.user.id) });
}

export async function update(req, res) {
  res.json({ data: await profileService.updateProfile(req.user.id, req.validated.body) });
}

export async function setSkills(req, res) {
  res.json({ data: await profileService.setSkills(req.user.id, req.validated.body.skills) });
}
