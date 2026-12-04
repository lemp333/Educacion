import { Suspense } from 'react'
import EducatorNav from '@/components/EducatorNav'

export default function CoordinatorLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col font-sans text-zinc-900">
      <Suspense fallback={<div className="h-16 bg-white border-b border-zinc-200" />}>
        <EducatorNav />
      </Suspense>
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  )
}
