// DS-Storybook Preview. Lädt das DS-Stylesheet (Tailwind + Tokens), den
// Theme-Class-Switch (hell/dunkel plus eine Demo-Marke, die zeigt, dass
// Komponenten einem Marken-Override folgen) und einen Sprach-Umschalter.
import type {Decorator, Preview} from '@storybook/react-vite'
import {withThemeByClassName} from '@storybook/addon-themes'
import {UiI18nProvider} from '../src/i18n/context'
import {de} from '../src/i18n/de'
import {TooltipProvider} from '../src/ui/tooltip'
import {ActionConfirmHostProvider} from '../src/internal/action-confirm/ActionConfirmHostProvider'

import '@fontsource-variable/inter'
import './preview.css'

// Mirrors what `UiProviders` gives an app, minus the theme provider: the
// theme class comes from the toolbar switch below.
const withProviders: Decorator = (Story, context) => {
  const story = (
    <TooltipProvider>
      <ActionConfirmHostProvider>
        {context.globals.density === 'compact' ? (
          <div data-density="compact">
            <Story />
          </div>
        ) : (
          <Story />
        )}
      </ActionConfirmHostProvider>
    </TooltipProvider>
  )
  return context.globals.locale === 'de' ? <UiI18nProvider {...de}>{story}</UiI18nProvider> : story
}

// A play function focuses and scrolls while the story renders. Text set in a fallback font grows once the web font
// arrives, and the browser's scroll anchoring then lands the story at a position that depends on the frame the font
// came in. The font (Latin and Latin Extended) is loaded before any story renders.
const loadFont = async () => {
  await document.fonts.load('1em "Inter Variable"', 'Aa\u0100')
  return {}
}

const preview: Preview = {
  loaders: [loadFont],
  parameters: {
    options: {
      storySort: {
        order: ['01 Tokens', '02 Layout', '03 Particles', '04 Atoms', '05 Molecules', '06 Organisms', '07 Templates', '08 Beispiele'],
      },
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    backgrounds: {disable: true},
    a11y: {
      element: '#storybook-root',
      manual: false,
    },
  },
  globalTypes: {
    locale: {
      description: 'Sprache der Komponenten-Labels',
      toolbar: {
        title: 'Sprache',
        icon: 'globe',
        items: [
          {value: 'en', title: 'English'},
          {value: 'de', title: 'Deutsch'},
        ],
        dynamicTitle: true,
      },
    },
    density: {
      description: 'Density tier',
      toolbar: {
        title: 'Density',
        icon: 'component',
        items: [
          {value: 'comfortable', title: 'Comfortable'},
          {value: 'compact', title: 'Compact'},
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {locale: 'en', density: 'comfortable'},
  decorators: [
    withProviders,
    withThemeByClassName({
      themes: {
        light: 'light',
        dark: 'dark',
        'demo brand': 'theme-demo',
        'demo brand dark': 'theme-demo dark',
      },
      defaultTheme: 'light',
    }),
  ],
}

export default preview
