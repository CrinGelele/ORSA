import React, { useEffect, useRef, useState } from 'react'

import { Navigate } from 'react-router-dom'

import { updateProfile } from '../api/profile'

import { primaryButtonClass } from '../components/AuthFormLayout'

import { getApiErrorMessage, useAuth } from '../context/AuthContext'



const fieldBoxClass =

  'rounded-xl border border-purple-500/20 bg-black/20 px-4 py-2.5 min-w-0'



const fieldInputClass =

  'w-full bg-transparent text-sm text-gray-200 outline-none placeholder:text-purple-500/50'



function formatDate(iso: string): string {

  if (!iso) return '—'

  try {

    return new Date(iso).toLocaleDateString('ru-RU', {

      day: 'numeric',

      month: 'long',

      year: 'numeric',

    })

  } catch {

    return iso

  }

}



interface ProfileFieldProps {

  label: string

  children: React.ReactNode

  className?: string

}



const ProfileField: React.FC<ProfileFieldProps> = ({

  label,

  children,

  className = '',

}) => (

  <div className={`${fieldBoxClass} ${className}`}>

    <p className="mb-1 text-xs text-purple-400/80">{label}</p>

    {children}

  </div>

)



const ProfilePage: React.FC = () => {

  const { user, loading, refreshUser } = useAuth()

  const fileInputRef = useRef<HTMLInputElement>(null)

  const [firstName, setFirstName] = useState('')

  const [lastName, setLastName] = useState('')

  const [photoPreview, setPhotoPreview] = useState<string | null>(null)

  const [photoFile, setPhotoFile] = useState<File | null>(null)

  const [error, setError] = useState<string | null>(null)

  const [success, setSuccess] = useState<string | null>(null)

  const [submitting, setSubmitting] = useState(false)



  useEffect(() => {

    if (!user) return

    setFirstName(user.first_name ?? '')

    setLastName(user.last_name ?? '')

    setPhotoPreview(user.photo_url || null)

    setPhotoFile(null)

  }, [user])



  if (!loading && !user) {

    return <Navigate to="/login" replace />

  }



  if (loading || !user) {

    return (

      <main className="flex min-h-0 flex-1 items-center justify-center p-4 text-purple-300">

        Загрузка…

      </main>

    )

  }



  const handlePhotoPick = () => fileInputRef.current?.click()



  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {

    const file = e.target.files?.[0]

    if (!file) return

    setPhotoFile(file)

    setPhotoPreview(URL.createObjectURL(file))

    e.target.value = ''

  }



  const handleSubmit = async (e: React.FormEvent) => {

    e.preventDefault()

    setError(null)

    setSuccess(null)

    setSubmitting(true)

    try {

      await updateProfile({

        first_name: firstName.trim(),

        last_name: lastName.trim(),

        photo: photoFile ?? undefined,

      })

      await refreshUser()

      setPhotoFile(null)

      setSuccess('Профиль сохранён')

    } catch (err) {

      setError(getApiErrorMessage(err, 'Не удалось сохранить профиль'))

    } finally {

      setSubmitting(false)

    }

  }



  const avatarLetter =

    (firstName[0] ?? lastName[0] ?? user.username[0] ?? '?').toUpperCase()



  return (

    <main className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4">

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-2">

        <div className="rounded-2xl border border-purple-500/20 bg-gray-900/60 px-5 py-5">

          <h1 className="mb-4 text-xl font-bold text-white">Профиль</h1>



          <form onSubmit={handleSubmit} className="flex flex-col gap-3">

            {error && (

              <p className="rounded-xl border border-red-500/30 bg-red-950/40 px-3 py-1.5 text-sm text-red-200">

                {error}

              </p>

            )}

            {success && (

              <p className="rounded-xl border border-emerald-500/30 bg-emerald-950/40 px-3 py-1.5 text-sm text-emerald-200">

                {success}

              </p>

            )}



            <div className="flex flex-col items-center gap-1.5 pb-1">

              <button

                type="button"

                onClick={handlePhotoPick}

                className="group relative h-20 w-20 overflow-hidden rounded-full border-2 border-purple-500/40 bg-gradient-to-br from-purple-600 to-indigo-600 transition-colors hover:border-purple-400/60"

              >

                {photoPreview ? (

                  <img

                    src={photoPreview}

                    alt=""

                    className="h-full w-full object-cover"

                  />

                ) : (

                  <span className="flex h-full w-full items-center justify-center text-2xl font-bold text-white">

                    {avatarLetter}

                  </span>

                )}

                <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-[10px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">

                  Изменить

                </span>

              </button>

              <input

                ref={fileInputRef}

                type="file"

                accept="image/jpeg,image/png,image/webp"

                className="hidden"

                onChange={handleFileChange}

              />

              <p className="text-[10px] text-purple-300/60">JPEG, PNG, WebP · до 5 МБ</p>

            </div>



            <div className="flex gap-3">

              <ProfileField label="Имя" className="flex-1">

                <input

                  id="first_name"

                  type="text"

                  value={firstName}

                  onChange={(e) => setFirstName(e.target.value)}

                  className={fieldInputClass}

                  placeholder="Имя"

                />

              </ProfileField>

              <ProfileField label="Фамилия" className="flex-1">

                <input

                  id="last_name"

                  type="text"

                  value={lastName}

                  onChange={(e) => setLastName(e.target.value)}

                  className={fieldInputClass}

                  placeholder="Фамилия"

                />

              </ProfileField>

            </div>



            <ProfileField label="Логин">

              <p className="text-sm text-gray-200">{user.username}</p>

            </ProfileField>



            <ProfileField label="Email">

              <p className="text-sm text-gray-200">{user.email}</p>

            </ProfileField>



            <ProfileField label="Дата регистрации">

              <p className="text-sm text-gray-200">

                {formatDate(user.registered_at)}

              </p>

            </ProfileField>



            <button

              type="submit"

              disabled={submitting}

              className={`${primaryButtonClass} mt-1`}

            >

              {submitting ? 'Сохранение…' : 'Сохранить'}

            </button>

          </form>

        </div>

      </div>

    </main>

  )

}



export default ProfilePage


