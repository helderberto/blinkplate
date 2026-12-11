# Render the baseline in the same job

The baseline is the merge-base of the base branch and `HEAD`, checked out in a temporary worktree and rendered in the same job as the new version, rather than screenshots stored in the repository or a service. Both sides then render on one machine with one browser and one set of fonts, so a diff comes from the code alone, and nothing has to be stored, uploaded or updated after a merge. The cost is a second install, build and start in every run.
