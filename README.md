# Kielder Owls

A classroom game about tawny owls, field voles and the timing of habitat management in Kielder Forest, Northumberland. Students protect a woodland clearing in selected springs or autumns over six years. The **Voles and owls** chart follows the vole and owl populations on the same seasonal timeline. The field notebook records counts for your woodland and an unmanaged comparison.

## Play

[Play Kielder Owls on GitHub Pages](https://benclunie.github.io/kielder-owls/)

Open `index.html` in a modern browser. In this source version, keep the HTML, JavaScript and CSS files together. The separately supplied standalone HTML also opens directly and includes all of those files internally. Both versions work offline. The game saves the current run in this browser when local storage is available.

## Host on GitHub Pages

1. Extract the ZIP. Place its contents, including `index.html`, in the root of a repository on the `main` branch. On an existing teaching website, put the files together in a new subfolder to give the game its own URL.
2. In **Settings → Pages**, choose **Deploy from a branch**, then **main** and **/(root)**. Save. For a site that is already serving its Pages source, add the game in that source directory.
3. Open the published URL shown in the Pages settings. Share this with students. No build or external assets are required.

[GitHub Pages publishing documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Rules and field evidence

Start with 30 occupied owl territories and try to reach 33 at the final spring census. **How to play** explains how to spend habitat credits. The **Field guide** gives the published sources and model assumptions.

The model is in `model.js`. Owl counts are expected pairs per 100 km² of woodland. Prey availability is expressed as equivalent voles per hectare of grassy habitat. Vole phases follow Kielder field data and owl breeding uses a fitted response from the published study. Refuge effects and survival rules are classroom assumptions.

- [Millon, Petty & Lambin (2010)](https://doi.org/10.1111/j.1365-2656.2009.01637.x)
- [Millon et al. (2014)](https://doi.org/10.1111/gcb.12546)
- [Petty (1999)](https://doi.org/10.1111/j.1469-7998.1999.tb01045.x)
