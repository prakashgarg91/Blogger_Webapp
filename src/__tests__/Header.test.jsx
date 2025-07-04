import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Header from '../components/Header'

describe('Header', () => {
  it('renders main title and navigation links', () => {
    render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>
    )
    expect(screen.getByRole('link', { name: /Blogger Manager/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Blogs/i })).toBeInTheDocument()
  })
})
