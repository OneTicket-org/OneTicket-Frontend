export function Status({ value }: { value: string }) {
  return <span className={'status status-' + value.toLowerCase()}><i />{value.replaceAll('_', ' ')}</span>
}
