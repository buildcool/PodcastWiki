## Content Review Checklist

- [ ] Evidence chips are accurate (`research`, `practitioner`, `personal_story`, `belief_practice`, `contested`)
- [ ] `belief_practice` is NOT used in `money` or `health` playbooks
- [ ] Timestamps (`▶`) land cleanly on the referenced claim (`span_matched` or `human_verified`)
- [ ] No medical dosages and no buy/sell/target-price investment calls
- [ ] Safety card (`content/safety.json`) is linked on confrontation / boundary scripts
- [ ] Non-English lines are marked `translated` with original-script span (<= 200 chars)
- [ ] No transcript excerpt longer than 200 characters was copied into `content/`
- [ ] `python -m pipeline.validate` passes with 0 errors
