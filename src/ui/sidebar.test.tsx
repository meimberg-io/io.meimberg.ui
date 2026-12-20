import {describe, expect, it} from 'vitest'
import {render} from '@testing-library/react'
import {SidebarMenu, SidebarMenuAction, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarProvider} from './sidebar'

function Item({action}: {action: boolean}) {
  return (
    <SidebarProvider>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton>A folder with a long name</SidebarMenuButton>
          <SidebarMenuBadge>1065</SidebarMenuBadge>
          {action && <SidebarMenuAction aria-label="Open" />}
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarProvider>
  )
}

describe('sidebar menu item', () => {
  it('keeps room for its badge, and for badge and action together, so the label never runs under them', () => {
    const {container, unmount} = render(<Item action={false} />)
    const button = () => container.querySelector('[data-sidebar="menu-button"]')!
    expect(button()).toHaveClass('[[data-sidebar=menu-item]:has(>[data-sidebar=menu-badge])>&]:pr-12')
    expect(button()).toHaveClass('[[data-sidebar=menu-item]:has(>[data-sidebar=menu-badge]):has(>[data-sidebar=menu-action])>&]:pr-[4.5rem]')
    unmount()
    const withAction = render(<Item action />)
    expect(withAction.container.querySelector('[data-sidebar="menu-badge"]')).toHaveClass('[[data-sidebar=menu-item]:has(>[data-sidebar=menu-action])>&]:right-7')
  })
})
