import type { FormEvent } from 'react'
import type { MenuCategory } from '../../types/menu'
import { adminDishFieldIds, adminDishFormId, type AdminDishFormErrors, type AdminDishFormValues } from './adminDishForm'

interface AdminDishFormFieldsProps {
  categories: readonly MenuCategory[]
  errors: AdminDishFormErrors
  onChange: (field: keyof AdminDishFormValues, value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  saveError: string
  values: AdminDishFormValues
}

/** Campos del plato (nombre, categoría, precio y descripción) con sus mensajes de error. */
export default function AdminDishFormFields({ categories, errors, onChange, onSubmit, saveError, values }: AdminDishFormFieldsProps) {
  return (
    <form className="admin-dish-form" id={adminDishFormId} noValidate onSubmit={onSubmit}>
      {saveError && <p className="admin-dish-field-error" role="alert">{saveError}</p>}
      <div className="admin-dish-field">
        <label htmlFor={adminDishFieldIds.name}>Nombre del plato <span aria-hidden="true">*</span></label>
        <input aria-describedby={errors.name ? 'admin-dish-name-error' : undefined} aria-invalid={Boolean(errors.name)} autoComplete="off" id={adminDishFieldIds.name} maxLength={80} onChange={(event) => onChange('name', event.target.value)} required value={values.name} />
        {errors.name && <p className="admin-dish-field-error" id="admin-dish-name-error" role="alert">{errors.name}</p>}
      </div>

      <div className="admin-dish-field">
        <label htmlFor={adminDishFieldIds.categoryId}>Categoría <span aria-hidden="true">*</span></label>
        <select aria-describedby={errors.categoryId ? 'admin-dish-category-error' : undefined} aria-invalid={Boolean(errors.categoryId)} id={adminDishFieldIds.categoryId} onChange={(event) => onChange('categoryId', event.target.value)} required value={values.categoryId}>
          <option value="">Selecciona una categoría</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
        {errors.categoryId && <p className="admin-dish-field-error" id="admin-dish-category-error" role="alert">{errors.categoryId}</p>}
      </div>

      <div className="admin-dish-field">
        <label htmlFor={adminDishFieldIds.price}>Precio de la primera presentación (S/) <span aria-hidden="true">*</span></label>
        <input aria-describedby={errors.price ? 'admin-dish-price-error' : 'admin-dish-price-hint'} aria-invalid={Boolean(errors.price)} id={adminDishFieldIds.price} inputMode="decimal" onChange={(event) => onChange('price', event.target.value)} placeholder="0.00" required value={values.price} />
        {errors.price
          ? <p className="admin-dish-field-error" id="admin-dish-price-error" role="alert">{errors.price}</p>
          : <p className="admin-dish-field-hint" id="admin-dish-price-hint">Usa hasta dos decimales. También puedes escribir coma decimal. Las demás presentaciones se conservan.</p>}
      </div>

      <div className="admin-dish-field">
        <label htmlFor="admin-dish-description">Descripción <span>(opcional)</span></label>
        <textarea id="admin-dish-description" maxLength={240} onChange={(event) => onChange('description', event.target.value)} rows={3} value={values.description} />
      </div>
    </form>
  )
}
