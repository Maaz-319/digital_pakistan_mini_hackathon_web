# Local security review, v4

Manual defensive review of the local Node server, browser app, data assembly, worker, portable build and tests. The Cloudflare security-audit-skill unit review guidance was consulted manually. GitHub cloning failed in this environment. The automated audit pipeline, dependency and chain passes and final-report script were not run. This report is not a complete Cloudflare audit or a production assessment.

## Findings addressed

| Area | Change | Remaining consideration |
| --- | --- | --- |
| Local server | Reject unexpected request bodies and cross-site subresources, limit request time, respect gzip exclusions | Keep loopback binding. Reassess TLS, proxy and traffic controls for public hosting. |
| Browser data | Restrict stored values, escape user text, detect changed or erased state across tabs, surface temporary storage | Simultaneous writes are not atomic. Browser storage is unencrypted. Avoid sensitive notes on shared devices. |
| Data and links | Validate public fields and checklist branches, restrict source URLs, withhold unsupported contacts and selected links | External sites can change. Recheck ownership and published facts. |
| Offline use | Use a build digest for cache names and remove obsolete app caches | Portable files must be redistributed after updates. File mode lacks server header enforcement. |

## Checks

The Node suite exercises English and Urdu routes, rendering, storage conflicts, releases, response policies and data checks. Browser smoke checks covered Urdu HEC and checklist screens, including a 390 px viewport. No authenticated backend, cloud database or external penetration testing was in scope.

The release review script scanned 43 runtime, input, build, test and package files including the portable HTML. No matching key, token, credential URL or password signatures were detected. No package dependencies were declared. The SHA-256 file list in review-manifest.json is unsigned. These checks cannot rule out unknown secrets or defects. Local Node and browser updates remain the operator's responsibility.
