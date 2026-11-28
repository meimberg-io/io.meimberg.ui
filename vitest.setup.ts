import {configure} from '@testing-library/react'
// Shared jsdom-Setup aus dem Package selbst (auch von Consumer-Apps genutzt).
import './src/testing/setup'

// `waitFor` and `findBy*` wait up to five seconds: a loaded machine or CI
// runner must not turn a debounce or a popover into a failure.
configure({asyncUtilTimeout: 5000})
