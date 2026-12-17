import { of } from 'rxjs'
import { NSOrgHierarchy } from '../../models/org-hierarchy.model'
import { MoveTermComponent } from './move-term.component'

describe('MoveTermComponent level 0', () => {
  const rootOrg: NSOrgHierarchy.IMoveOrg = { id: 'root', name: 'Root Ministry', level: 0 }
  let treeSvc: jasmine.SpyObj<any>
  let snackBar: jasmine.SpyObj<any>
  let dialogRef: jasmine.SpyObj<any>

  const create = (organisationLevel: number, currentParent: NSOrgHierarchy.IMoveOrg | null = null) => {
    const data: NSOrgHierarchy.IMoveDialogData = {
      organisation: { id: 'org', name: 'Org', level: organisationLevel },
      currentParent,
      rootOrg,
      levels: [{ level: 1, name: 'Department' }, { level: 2, name: 'Division' }, { level: 3, name: 'Section' }],
    }
    const component = new MoveTermComponent(dialogRef, data, treeSvc, snackBar)
    component.ngOnInit()
    return component
  }

  beforeEach(() => {
    treeSvc = jasmine.createSpyObj('TreeHierarchyService', ['lookupHierarchyOrgs', 'moveOrgHierarchy', 'isActionSuccess'])
    treeSvc.lookupHierarchyOrgs.and.returnValue(of({ count: 0, page: 0, limit: 20, organizations: [] }))
    snackBar = jasmine.createSpyObj('MatSnackBar', ['open'])
    dialogRef = jasmine.createSpyObj('MatDialogRef', ['close'])
  })

  it('should list level 0 (root org) before the tree levels', () => {
    const component = create(2, { id: 'p', name: 'Parent', level: 1 })
    expect(component.levels.map(l => l.level)).toEqual([0, 1, 2, 3])
    expect(component.levels[0].name).toBe('Root Ministry')
  })

  it('should keep level 0 enabled for a level 1 organisation but leave the root org unselected and disabled', () => {
    const component = create(1, rootOrg)
    expect(component.isLevelDisabled({ level: 0, name: '' })).toBe(false)
    component.selectLevel(component.levels[0])
    expect(treeSvc.lookupHierarchyOrgs).not.toHaveBeenCalled()
    expect(component.parentOrgControl.value).toBeNull()
    expect(component.selectedParent).toBeNull()
    expect(component.filteredOptions.map(o => o.id)).toEqual(['root'])
    expect(component.isCurrentParent(component.filteredOptions[0])).toBe(true)
    expect(component.canMove).toBe(false)
  })

  it('should treat the root org as the current parent of a level 1 organisation even without currentParent', () => {
    const component = create(1, null)
    component.selectLevel(component.levels[0])
    expect(component.parentOrgControl.value).toBeNull()
    expect(component.isCurrentParent(rootOrg)).toBe(true)
  })

  it('should select the root org for level 0 without calling the org lookup', () => {
    const component = create(2, { id: 'p', name: 'Parent', level: 1 })
    component.selectLevel(component.levels[0])
    expect(treeSvc.lookupHierarchyOrgs).not.toHaveBeenCalled()
    expect(component.selectedParent && component.selectedParent.id).toBe('root')
    expect(component.parentOrgControl.value).toBe('root')
    expect(component.filteredOptions.map(o => o.id)).toEqual(['root'])
    expect(component.canMove).toBe(true)

    component.onParentSelectOpenedChange(true, {} as any)
    expect(treeSvc.lookupHierarchyOrgs).not.toHaveBeenCalled()
    expect(component.filteredOptions.map(o => o.id)).toEqual(['root'])
    component.onParentSelectOpenedChange(false, {} as any)
  })

  it('should still call the org lookup for other levels', () => {
    const component = create(3, { id: 'p', name: 'Parent', level: 2 })
    component.selectLevel(component.levels[1])
    component.onParentSelectOpenedChange(true, {} as any)
    expect(treeSvc.lookupHierarchyOrgs).toHaveBeenCalledWith('root', 1, 'org', 0, '')
    component.onParentSelectOpenedChange(false, {} as any)
  })
})
