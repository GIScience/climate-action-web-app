import { provideHttpClient } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { getTranslocoTestingModule } from '../../../testing/test-helpers'
import { SearchComponent } from './search.component'

describe('SearchComponent', () => {
    let component: SearchComponent
    let fixture: ComponentFixture<SearchComponent>

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [SearchComponent, getTranslocoTestingModule()],
            providers: [provideHttpClient(), provideHttpClientTesting()]
        }).compileComponents()

        fixture = TestBed.createComponent(SearchComponent)
        component = fixture.componentInstance
        fixture.detectChanges()
    })

    it('should create', () => {
        expect(component).toBeTruthy()
    })
})
