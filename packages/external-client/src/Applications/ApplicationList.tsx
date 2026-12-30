import { Box, Chip, Button, Tooltip, Typography, Link } from "@mui/material"
import { useState, useCallback, useEffect, useContext } from "react"
import {
    FunctionField,
    Identifier,
    List,
    Loading,
    TextField,
    useDataProvider,
    useGetIdentity,
    useRedirect,
    useUpdate,
    useRefresh,
    Pagination
} from "react-admin"
import CustomDatagrid from "../common/components/CustomDatagrid/CustomDatagrid"
import { ListActions } from "../common/components/ListActions/ListActions"
import { ListAside } from "../common/components/ListAside/ListAside"
import { DatagridStyles } from "../common/styles/DatagridStyles"
import { SharedWithModal } from "../common/components/SharedWithField/SharedWithModal"
import { UserContext } from "../common/contexts/UserContext"
import DeleteIcon from "@mui/icons-material/Delete"
import ModalButton from "../common/components/BCGovModal/BCGovModalButton"
import BCGovModal from "../common/components/BCGovModal/BCGovModal"

export const applicationStatusFilters = {
    All: { label: "All", status: ["Draft", "New"] },
    NotSubmitted: { label: "Draft", status: ["Draft"] },
    Submitted: { label: "Submitted", status: ["New"] }
}

export const ApplicationList = (props: any) => {
    const [statusFilter, setStatusFilter] = useState(applicationStatusFilters["All"])
    const { identity } = useGetIdentity()
    const redirect = useRedirect()
    const refresh = useRefresh()
    const [modalIsOpen, setModalIsOpen] = useState(false)
    const [disclaimerModalIsOpen, setDisclaimerModalIsOpen] = useState(false)
    const [sharedUsers, setSharedUsers] = useState([])
    const [sharedFormId, setSharedFormId] = useState("")
    const [allowSharing, setAllowSharing] = useState(false)
    const dataProvider = useDataProvider()
    const [synced, setSynced] = useState(false)
    const [isFetching, setIsFetching] = useState(false)
    const [ready, setReady] = useState(false)
    const ec = useContext(UserContext)
    const [update] = useUpdate()

    const syncApplications = useCallback(() => {
        dataProvider.sync("applications").then(({ data }) => {
            setSynced(true)
        })
    }, [dataProvider])

    const handleRowClick = (id: Identifier, resource: string, record: any) => {
        if (record.status === "Draft" && record.id && record.form_submission_id) {
            const formURL = process.env.REACT_APP_DRAFT_URL + record.form_submission_id + `&stream=${record.form_type}`
            window.open(formURL, "_blank")?.focus()
            dataProvider.mark(resource, { id: record.id })
            redirect("/", "applications")
        } else if (record.id && record.form_submission_id) {
            const formURL = process.env.REACT_APP_VIEW_URL + record.form_submission_id + `&stream=${record.form_type}`
            window.open(formURL, "_blank")?.focus()
            redirect("/", "applications")
        } else {
            return "" // rowClick expects a path to be returned
        }
    }

    const openDisclaimerModal = useCallback(() => {
        setDisclaimerModalIsOpen(true)
    }, [])

    const closeDisclaimerModal = useCallback(() => {
        setDisclaimerModalIsOpen(false)
    }, [])

    const closeModal = useCallback(() => {
        setSharedFormId("")
        setSharedUsers([])
        setModalIsOpen(false)
    }, [])

    useEffect(() => {
        setAllowSharing(identity && identity.businessGuid && identity.businessName)
    }, [identity])

    useEffect(() => {
        if (synced && !isFetching) {
            setReady(true)
        }
    }, [isFetching])

    useEffect(() => {
        if (identity && ec.profileExists && !synced) {
            syncApplications()
        }
    }, [identity, ec.profileExists])

    return (
        <>
            <Box id="main-content-custom" tabIndex={0} aria-label="main content" mt={1}>
                {!ready && <Loading sx={{ marginTop: 20 }}></Loading>}
                {identity !== undefined && (
                    <>
                        {synced && (
                            <Box hidden={!ready}>
                                <List
                                    {...props}
                                    actions={<ListActions createButtonLabel="New Application" />}
                                    filter={statusFilter}
                                    filterDefaultValues={applicationStatusFilters["All"]}
                                    aside={
                                        <ListAside
                                            statusFilters={applicationStatusFilters}
                                            statusFilter={statusFilter}
                                            setStatusFilter={setStatusFilter}
                                        />
                                    }
                                    sort={{
                                        field: "created_date,form_submitted_date,updated_date",
                                        order: "DESC"
                                    }}
                                    pagination={
                                        <Box
                                            sx={{
                                                width: "100%",
                                                display: "flex",
                                                paddingTop: 0
                                            }}
                                        >
                                            <Box sx={{ flex: 1 }}>
                                                <ModalButton
                                                    text="Don't see your application?"
                                                    showIcon={true}
                                                    onClick={openDisclaimerModal}
                                                    ariaHasPopup="dialog"
                                                />
                                            </Box>
                                            <Box sx={{ flex: 2 }}>
                                                <Pagination></Pagination>
                                            </Box>
                                        </Box>
                                    }
                                >
                                    <CustomDatagrid
                                        sx={DatagridStyles}
                                        rowClick={handleRowClick}
                                        ariaLabel="applications list"
                                        setIsFetching={setIsFetching}
                                    >
                                        <TextField label="Submission ID" source="form_confirmation_id" emptyText="-" />
                                        <TextField label="Application Type" source="form_type" emptyText="-" />
                                        <TextField label="Organization" source="organization" emptyText="-" />
                                        <FunctionField
                                            label="Created Date"
                                            sortBy="created_date"
                                            sortByOrder="DESC"
                                            render={(record: any) => {
                                                return record.created_date
                                                    ? new Date(record.created_date).toLocaleDateString()
                                                    : "-"
                                            }}
                                        />
                                        <FunctionField
                                            label="Submitted Date"
                                            sortBy="form_submitted_date,updated_date,created_date"
                                            sortByOrder="DESC"
                                            render={(record: any) => {
                                                return record.form_submitted_date
                                                    ? new Date(record.form_submitted_date).toLocaleDateString()
                                                    : "-"
                                            }}
                                        />
                                        <FunctionField
                                            label="Status"
                                            sortBy="status"
                                            render={(record: any) => {
                                                return (
                                                    <Box display="flex" width="100%" justifyContent="flex-start">
                                                        <Chip
                                                            label={
                                                                record.status === "Draft"
                                                                    ? "Draft"
                                                                    : record.status === "New"
                                                                      ? "Submitted"
                                                                      : record.status === "In Progress"
                                                                        ? "Processing"
                                                                        : record.status === "Completed"
                                                                          ? "Completed"
                                                                          : "Cancelled"
                                                            }
                                                            size="small"
                                                            color={
                                                                record.status === "Draft"
                                                                    ? "secondary"
                                                                    : record.status === "New"
                                                                      ? "info"
                                                                      : record.status === "In Progress"
                                                                        ? "warning"
                                                                        : record.status === "Completed"
                                                                          ? "success"
                                                                          : record.status === "Cancelled"
                                                                            ? "error"
                                                                            : "primary"
                                                            }
                                                        />
                                                    </Box>
                                                )
                                            }}
                                        />
                                        <FunctionField
                                            render={(record: any) => (
                                                <>
                                                    {record.status === "Draft" && (
                                                        <Tooltip title="Delete Application">
                                                            <Button
                                                                onClick={(e) => {
                                                                    e.stopPropagation()
                                                                    if (
                                                                        window.confirm(
                                                                            "Are you sure you want to delete this application?"
                                                                        )
                                                                    ) {
                                                                        const diff = { status: "Deleted" }
                                                                        update(
                                                                            "applications",
                                                                            {
                                                                                id: record.id,
                                                                                data: diff,
                                                                                previousData: undefined
                                                                            },
                                                                            {
                                                                                onSuccess: () => {
                                                                                    refresh()
                                                                                }
                                                                            }
                                                                        )
                                                                    }
                                                                }}
                                                                sx={{ minWidth: "3em", padding: "0 !important" }}
                                                                aria-label="Delete Application"
                                                            >
                                                                <DeleteIcon />
                                                            </Button>
                                                        </Tooltip>
                                                    )}
                                                </>
                                            )}
                                        />
                                    </CustomDatagrid>
                                </List>
                            </Box>
                        )}
                    </>
                )}
            </Box>
            {allowSharing && (
                <Box>
                    <SharedWithModal
                        isOpen={modalIsOpen}
                        onRequestClose={closeModal}
                        contentLabel="shared users"
                        formId={sharedFormId}
                        sharedUsers={sharedUsers}
                        resource="applications"
                    />
                </Box>
            )}
            <Box>
                <BCGovModal
                    isOpen={disclaimerModalIsOpen}
                    onRequestClose={closeDisclaimerModal}
                    contentLabel="Don't see your application?"
                >
                    <div className="accessibility-features-modal-container">
                        <div className="accessibility-features-title">
                            <h1>Don't see your application?</h1>
                            <p>
                                Your application might have been automatically hidden if it hasn't been updated in over
                                30 days.
                                <br />
                                <br />
                                <span>For missing application inquiries, please email the CEP team at </span>
                                <a href="mailto:CEPTEAM@gov.bc.ca">CEPTEAM@gov.bc.ca</a>
                            </p>
                        </div>
                    </div>
                </BCGovModal>
            </Box>
        </>
    )
}
