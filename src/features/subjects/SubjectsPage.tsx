import { useSearchParams } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
import { Select } from '../../components/ui/Select'
import { Tabs } from '../../components/ui/Tabs'
import { useAuth } from '../auth/useAuth'
import { useOrganizationOptions } from '../organizations/organizations.queries'
import { OrganizationSubjectsEditor } from './OrganizationSubjectsEditor'
import { SubjectCatalogManager } from './SubjectCatalogManager'

type Tab = 'catalog' | 'organizations'

/**
 * Subjects. An organization administrator picks the subjects their
 * organization teaches; a global administrator also manages the main
 * subjects (and their topics) every organization and independent student
 * uses, and any organization's subjects.
 */
export function SubjectsPage() {
  const { isSuperAdmin } = useAuth()

  if (!isSuperAdmin) {
    return <OrganizationSubjectsEditor organizationId={null} />
  }

  return <SuperAdminSubjects />
}

function SuperAdminSubjects() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab: Tab = searchParams.get('tab') === 'organizations' ? 'organizations' : 'catalog'
  const organizationValue = searchParams.get('organization_id') ?? ''
  const { data: organizations = [] } = useOrganizationOptions()

  const setParam = (key: string, value: string) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )

  return (
    <div className="space-y-5">
      <Tabs<Tab>
        items={[
          { value: 'catalog', label: 'Ana dersler' },
          { value: 'organizations', label: 'Kurumların dersleri' },
        ]}
        value={tab}
        onChange={(value) => setParam('tab', value === 'catalog' ? '' : value)}
      />

      {tab === 'catalog' ? (
        <SubjectCatalogManager />
      ) : (
        <div className="space-y-4">
          <Card className="p-4">
            <div className="max-w-sm">
              <Select
                id="subjects-organization"
                label="Kurum"
                value={organizationValue}
                onChange={(event) => setParam('organization_id', event.target.value)}
              >
                <option value="">Kurum seçin</option>
                {organizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.name}
                    {(organization.subjects ?? []).length === 0 ? ' · ders seçilmemiş' : ` · ${organization.subjects?.length} ders`}
                  </option>
                ))}
              </Select>
            </div>
          </Card>
          {organizationValue ? (
            <OrganizationSubjectsEditor organizationId={Number(organizationValue)} />
          ) : (
            <p className="text-sm text-slate-500">Derslerini düzenlemek için bir kurum seçin.</p>
          )}
        </div>
      )}
    </div>
  )
}
