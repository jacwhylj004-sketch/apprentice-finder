# Apprentice Finder

A personal app for finding apprenticeships in England. The adverts come from [GOV.UK Find an apprenticeship](https://www.findapprenticeship.service.gov.uk/) and contain public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Not connected with GOV.UK or the Department for Education.

`collector/collect.py` reads the adverts and the workflow in `.github/workflows` runs it five times a day. The list is on the `data` branch. Nothing about the person using the app is stored here: their grades and choices stay on their own device.
