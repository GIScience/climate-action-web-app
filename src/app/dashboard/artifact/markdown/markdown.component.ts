import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, Input, OnInit, ViewEncapsulation, inject } from '@angular/core'
import { DomSanitizer, SafeHtml } from '@angular/platform-browser'
import { Remarkable } from 'remarkable'
import { ArtifactService } from '../artifact.service'

@Component({
    selector: 'app-markdown',
    imports: [],
    templateUrl: './markdown.component.html',
    styleUrls: ['./markdown.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    encapsulation: ViewEncapsulation.None
})
export class MarkdownComponent implements OnInit {
    private http = inject(HttpClient)
    private sanitizer = inject(DomSanitizer)
    private artifactService = inject(ArtifactService)

    @Input() url: string | undefined
    @Input() rawMarkdown: string | undefined
    markdownContent: SafeHtml | '' = ''

    private mdParser: Remarkable

    constructor() {
        this.mdParser = new Remarkable('full', {
            html: false,
            breaks: false,
            typographer: true,
            quotes: '“”‘’'
        })
    }

    ngOnInit(): void {
        if (this.url) {
            this.loadMarkdownFromUrl()
        } else if (this.rawMarkdown) {
            this.parseMarkdown(this.rawMarkdown)
        }
    }

    private loadMarkdownFromUrl(): void {
        if (this.url) {
            this.http.get(this.url, { responseType: 'text' }).subscribe({
                next: data => {
                    this.parseMarkdown(data)
                },
                error: error => this.artifactService.handleLoadError('Error fetching markdown content:', error)
            })
        } else {
            console.error('URL is undefined')
        }
    }

    private parseMarkdown(markdown: string): void {
        let html = this.mdParser.render(markdown)
        html = this.rewriteLinks(html)
        this.markdownContent = this.sanitizer.bypassSecurityTrustHtml(html)
    }

    private rewriteLinks(html: string) {
        const baseUrl = location.href.split('#')[0]
        const parser = new DOMParser()
        const doc = parser.parseFromString(html, 'text/html')

        // Open external links in a new tab
        doc.querySelectorAll('a[href^="http://" i], a[href^="https://" i]').forEach(link => {
            link.setAttribute('target', '_blank')
            link.setAttribute('rel', 'noopener noreferrer')
        })

        const footnoteLinks = doc.querySelectorAll('a[href^="#fn"], a[href^="#fnref"]')
        footnoteLinks.forEach(link => {
            const originalHref = link.getAttribute('href')
            if (originalHref) {
                link.setAttribute('href', `${baseUrl}${originalHref}`)
            }
        })

        return doc.body.innerHTML
    }
}
