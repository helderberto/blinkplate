# A broken page can't be approved

A page with an HTTP error, an uncaught page error, a console error, a blank screenshot or a failed load is broken, and fails whatever the approval rules, trailers or labels say. Approval exists for intended visual changes; letting it cover a broken page would let one label merge exactly what blinkplate is meant to stop. Noise that isn't the app's, such as a third-party console message, is filtered with `ignoreConsole` instead.
