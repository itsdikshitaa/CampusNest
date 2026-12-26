export const money = value => value == null ? 'Not listed' : '₹' + value.toLocaleString('en-IN')
export const sharingTypes = ['Single', 'Double', 'Triple']
export const genders = ['Girls', 'Boys', 'Co-ed']
export const initialFilters = {
  search: '', field: '', origin: null, budget: '', sharing: '', gender: '',
  meals: false, distance: '', availability: ''
}

export const homeFilters = { ...initialFilters, search: 'LPU', field: 'college' }

export async function request(path = '', method = 'GET', body) {
  const response = await fetch('/api/rooms' + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: JSON.stringify(body)
  })
  if (response.status === 204) return
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || 'Could not complete your request.')
  return data
}

export async function preparePhoto(file) {
  if (file.size > 10000000) throw new Error('Choose a photo under 10 MB.')
  const image = await createImageBitmap(file).catch(() => {
    throw new Error('Choose a valid JPEG, PNG or WebP photo.')
  })
  const scale = Math.min(1, 1000 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return canvas.toDataURL('image/jpeg', 0.8)
}
