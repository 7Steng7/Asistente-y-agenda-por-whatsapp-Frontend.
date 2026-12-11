export function ComingSoonPage({ title }: { title: string }) {
  return (
    <div className="p-6 lg:p-8">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-muted">Esta pantalla está en construcción.</p>
    </div>
  )
}
