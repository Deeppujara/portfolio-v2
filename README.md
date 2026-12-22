# Deep Pujara portfolio

The site has one layout with light and matte-charcoal dark appearances. The main page leads with audio, vision, sensor systems, and embedded ML. It includes a separate photovoltaic case study and the original supporting records.

## Run and deploy

Extract the source ZIP and merge your original `assets/` folder into the `assets/` folder beside `index.html`. Keep the folder structure and filenames, including `assets/web/` for the photos and logos. Open that `index.html` directly, or run `python3 -m http.server 8000` from its folder and open `http://localhost:8000/`. The source site reads those local files even without internet access. The source uses the existing Vercel layout with `api/`, `css/`, `js/`, and `assets/`. For API routes, install locked dependencies with `npm ci` and use the existing Vercel development setup.

Merge the source into your existing portfolio project while retaining its original `assets/` directory. The source ZIP includes the supplied résumé and font files. Original photo and certificate binaries were outside the shared workspace. The original relative filenames are preserved, and `assets/data/original-assets.json` lists every required path and its existing published URL. Keep the originals in the project before replacing the live site so the evidence continues to work independently of the online preview.

The separate HTML preview uses the current public site to load all original images and supporting files. Its résumé is embedded, and its contact form opens an email draft.

## Documentation index

The page keeps its publications, evidence sources, certificates, review records, awards, membership records, talks, and recommendation links. Use the documentation search to find records by title, category, year, or source. Each row has a stable anchor, such as `#evidence-fie-2025-review`. Keep those anchors when editing records so existing shared references continue to work.

## Automatically refresh research metrics

The Google Scholar snapshot shows 75 citations, h-index 5, and i10-index 3 as captured on December 22, 2026. The site keeps that dated snapshot and the manually documented peer-review count when the live services are unavailable.

1. In your Vercel project, open **Settings → Environment Variables**. Add the keys authorized for the environment below. Keep the keys server-side and redeploy to apply them. [Vercel environment variables](https://vercel.com/docs/environment-variables)
2. For Google Scholar, set `SERPAPI_API_KEY`. `/api/scholar` checks author `5-SoP5gAAAAJ` and updates total citations, h-index, i10-index, matching per-paper citation counts, and additional Scholar entries. Google Scholar calculates its counts after it indexes the new citing material. [Google Scholar profiles](https://scholar.google.com/intl/en/scholar/citations.html) · [SerpApi Google Scholar Author API](https://serpapi.com/google-scholar-author-api)
3. For Web of Science, set `WOS_RESEARCHER_API_KEY` with an authorized **Web of Science Researcher API** key. Clarivate requires a paid Researcher API license in addition to a Web of Science subscription. Check that the license covers displaying the aggregate metric publicly. `/api/reviews` reads the total number of pre-publication review records for `PAV-3898-2025` and returns only that number and the check time. The portfolio labels it separately from the manually documented review count. [Clarivate Researcher API](https://developer.clarivate.com/apis/wos-researcher)
4. In your Web of Science profile **Settings → Peer review preferences**, enable **Automatically add reviews completed for partnered journals and funders**. Follow Clarivate’s instructions for journals outside the partnership. The portfolio receives the updated count after Web of Science records the review. [Clarivate reviewer recognition](https://clarivate.com/academia-government/scientific-and-academic-research/publisher-solutions/web-of-science-reviewer-recognition-service/get-recognition-for-your-peer-reviews/)

The Vercel CDN caches successful responses for six hours by default. Set `METRICS_CACHE_SECONDS=3600` for hourly cache expiry if it fits your API quotas. A visit after expiry can trigger a refresh, and that visit may briefly see the cached value. There is no recurring job running between visits. Provider indexing, verification, and caching determine when a change first becomes available. [Vercel CDN caching](https://vercel.com/docs/caching/cache-control)

On a deployed site, check `/api/scholar` and `/api/reviews` for the public sanitized response. A route returns HTTP 204 if its key is absent. The standalone HTML shows the saved snapshot and accompanying profile links.

## Documented reviews and LinkedIn

Update the manually documented review and disclosure totals in `assets/data/portfolio.json`. Keep the supporting evidence entries in `index.html` up to date. Add LinkedIn stories to the same JSON file with a title, public post URL, category, and optional date and place. Categories are `conference`, `research`, `industry`, and `teaching`. [LinkedIn Posts API](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api)

## Contact

The public contact address, email-app link, and deployed contact-form recipient are `dpujara2738@gmail.com`. Set `RESEND_API_KEY` in Vercel. If the default Resend test sender cannot deliver to that inbox, set `RESEND_FROM_EMAIL` to a sender on your verified Resend domain, such as `Portfolio Contact <contact@your-domain.com>`. [Resend sender restrictions](https://resend.com/docs/api-reference/errors)
