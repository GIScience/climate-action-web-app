import { CommonModule } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core'
import { TranslocoModule } from '@jsverse/transloco'
import { Papa } from 'ngx-papaparse'
import { ArtifactService } from '../artifact.service'

@Component({
    selector: 'app-table',
    imports: [CommonModule, TranslocoModule],
    templateUrl: './table.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrls: ['./table.component.scss']
})
export class TableComponent implements OnInit {
    private http = inject(HttpClient)
    private papa = inject(Papa)
    private artifactService = inject(ArtifactService)

    @Input() url: string | undefined
    csvData?: object[]

    ngOnInit(): void {
        if (!this.url) return

        this.http.get(this.url, { responseType: 'text' }).subscribe({
            next: data => this.parseCSVData(data),
            error: error => this.artifactService.handleLoadError('Failed to load CSV:', error)
        })
    }

    private parseCSVData(csvData: string): void {
        this.papa.parse(csvData, {
            header: false,
            skipEmptyLines: true,
            complete: result => {
                this.csvData = result.data
            }
        })
    }
}
