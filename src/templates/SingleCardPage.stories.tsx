import type {Meta, StoryObj} from '@storybook/react-vite'
import {TextField} from '../atoms/TextField'
import {FormField} from '../molecules/FormField'
import {Building2, Lock, Mail, MailCheck} from '../particles/icons'
import {SingleCardPage} from './SingleCardPage'

const MusterwerkGlyph = () => (
  <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <rect width="32" height="32" rx="8" className="fill-primary" />
    <path d="M8 23V10l8 7 8-7v13h-3.5v-6L16 21l-4.5-4v6H8Z" className="fill-primary-foreground" />
  </svg>
)

const logo = {mark: <MusterwerkGlyph />, wordmark: 'Musterwerk'}

const meta: Meta<typeof SingleCardPage> = {
  title: '07 Templates/SingleCardPage',
  component: SingleCardPage,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'One card in the middle of the window, outside the app frame: signing in, no access, a confirmation, a missing route. Logo or ' +
          'the icon of a state above the title, then description, notice, own content and the actions at the width of the card; an action ' +
          '`primary` is the solid button. No hook: it renders in a server component (actions from there only with `href`).',
      },
    },
  },
}
export default meta

type Story = StoryObj<typeof SingleCardPage>

/** Signing in with two ways, the first the solid button. */
export const SignIn: Story = {
  args: {
    logo,
    title: 'Sign in',
    description: 'Plant operations for every site of Musterwerk.',
    actions: [
      {id: 'sso', label: 'Sign in with the company account', icon: Building2, href: '#sso', primary: true},
      {id: 'mail', label: 'Sign in with a mail link', icon: Mail, href: '#mail'},
    ],
    footnote: 'Musterwerk Plant Operations 2.4',
  },
}

/** Signing in failed: the notice announces itself, the actions stay. */
export const SignInFailed: Story = {
  args: {
    ...SignIn.args,
    notice: {title: 'Signing in failed', text: 'The company account did not answer. Try again in a moment.'},
  },
}

/** A form of the app as the card's content, on the wider card. */
export const WithForm: Story = {
  args: {
    logo,
    size: 'md',
    title: 'Sign in with a mail link',
    description: 'We send a link to your address; it signs you in for 30 days.',
    children: (
      <FormField label="Mail address">
        <TextField type="email" placeholder="name@musterwerk.example" />
      </FormField>
    ),
    actions: [
      {id: 'send', label: 'Send the link', href: '#send', primary: true},
      {id: 'back', label: 'Other ways to sign in', href: '#back'},
    ],
  },
}

/** The account is signed in but not admitted: the icon of the state instead of the logo. */
export const NoAccess: Story = {
  args: {
    icon: Lock,
    tone: 'warning',
    title: 'No access to Plant Operations',
    description: 'You are signed in as ada@musterwerk.example, but this account is not admitted. Ask your plant manager for access.',
    actions: [
      {id: 'other', label: 'Sign in with another account', href: '#other', primary: true},
      {id: 'site', label: 'Go to the Musterwerk site', href: '#site'},
    ],
  },
}

/** A confirmation after an action, with one way on. */
export const Confirmation: Story = {
  args: {
    icon: MailCheck,
    tone: 'success',
    title: 'Check your mail',
    description: 'The link is on its way to ada@musterwerk.example and works for 15 minutes.',
    actions: [{id: 'resend', label: 'Send it again', href: '#resend'}],
  },
}
