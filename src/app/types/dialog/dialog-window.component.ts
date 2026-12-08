import { ChangeDetectionStrategy, Component, inject } from '@angular/core'
import { MatButtonModule } from '@angular/material/button'
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog'
import { TranslocoModule, TranslocoService } from '@jsverse/transloco'
import { LucideX } from '@lucide/angular'
import { FormlyField, FormlyFieldConfig } from '@ngx-formly/core'
import { NgScrollbarModule } from 'ngx-scrollbar'
import { ToastrService } from 'ngx-toastr'
@Component({
    selector: 'app-dialog-window',
    imports: [FormlyField, MatDialogModule, MatButtonModule, LucideX, NgScrollbarModule, TranslocoModule],
    templateUrl: './dialog-window.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrls: ['./dialog-window.component.scss']
})
export class DialogWindowComponent {
    dialogRef = inject<MatDialogRef<DialogWindowComponent>>(MatDialogRef)
    private toastr = inject(ToastrService)
    private translocoService = inject(TranslocoService)
    data = inject<FormlyFieldConfig>(MAT_DIALOG_DATA)

    closeDialog(): void {
        if (confirm(this.translocoService.translate('dialog.confirmClose'))) {
            this.resetDialog()
            this.dialogRef.close()
        }
    }

    saveDialog(): void {
        this.dialogRef.close()
        const translatedLabel = this.translocoService.translate(this.data.props?.label || '')
        this.toastr.success(this.translocoService.translate('dialog.valuesSaved', { label: translatedLabel }), '', {
            timeOut: 4000
        })
    }

    resetDialog(): void {
        this.resetFieldGroup(this.data.fieldGroup || [])
        const translatedLabel = this.translocoService.translate(this.data.props?.label || '')
        this.toastr.info(this.translocoService.translate('dialog.valuesReset', { label: translatedLabel }), '', {
            timeOut: 4000
        })
    }

    private resetFieldGroup(fieldGroup: FormlyFieldConfig[]): void {
        fieldGroup.forEach(field => {
            if (field.fieldGroup) {
                this.resetFieldGroup(field.fieldGroup)
            } else if (field.formControl) {
                field.formControl.reset()
                field.formControl.markAsPristine()
                field.formControl.markAsUntouched()
            }
        })
    }
}
