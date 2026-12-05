/* eslint-disable camelcase */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable import/prefer-default-export */
import { knex } from "../config/db-config"
import * as applicationService from "../services/application.service"
import * as formService from "../services/form.service"

const updateApplication = async (application: any, data: any, username: string, trx: any) => {
    const numUpdated = await applicationService.updateApplication(application.id, username, data, trx)
    return numUpdated
}

export const updateChefsCatchment = async (formType: string, submissionID: string, catchment: number) => {
    const formID = process.env.CEP_FORM_ID as string
    const formPass = process.env.CEP_FORM_PASS as string
    if (submissionID && formID && formPass) {
        await formService
            .getSubmission(formID, formPass, submissionID)
            .then(async (submission) => {
                await formService
                    .updateSubmissionCatchment(submissionID, submission, catchment)
                    .then(() => {
                        console.log(
                            `[transactions] chefs update submission catchment call succeeded for submission id ${submissionID} with catchment ${catchment}`
                        )
                    })
                    .catch((e) => {
                        console.log(
                            `[transactions] chefs update submission catchment call failed for submission id ${submissionID} with catchment ${catchment} with error ${e} - this shouldn't happen!`
                        )
                    })
            })
            .catch((e) => {
                console.log(
                    `[transactions] chefs GET submission call failed for submission id ${submissionID} with error ${e} - this shouldn't happen!`
                )
            })
    } else {
        console.log(
            `[transactions] unable to update catchment for chefs form for submission id ${submissionID} - misconfiguration - this shouldn't happen!`
        )
    }
}

export const updateApplicationWithSideEffects = async (application: any, username: string, data: any) =>
    knex.transaction(async (trx: any) => updateApplication(application, data, username, trx))
