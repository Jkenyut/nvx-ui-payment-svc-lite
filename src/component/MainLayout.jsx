import {
    Box,
    Button,
    Collapse,
    IconButton,
    Modal,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography,
    TextField
} from '@mui/material';

import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';

import PropTypes from 'prop-types';

import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import SendIcon from '@mui/icons-material/Send';

import { useEffect, useState, useMemo } from 'react';
import { fetchWithRequestID } from '../hooks/fetch';
import { v4 as uuidv4 } from 'uuid';
import Alert from '@mui/material/Alert';
import { useSSE } from "../hooks/sseStream";
import { TimeToLocal } from '../util/util';

const style = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    bgcolor: 'background.paper',
    boxShadow: 24,
    p: 4,
    borderRadius: 2
};

// ================= ROW =================
function Row({ row, onOpen }) {
    const [open, setOpen] = useState(false);

    const { data: streamData, status } = useSSE(
        `http://localhost:8081/transactions/stream?account_id=${row.account_id}`
    );

    const [accountStream, setAccountStream] = useState({
        account_id: row.account_id,
        balance: 0,
        entries: [],
    });


    useEffect(() => {
        if (!streamData.length) return;

        const latest = streamData[0];
        setAccountStream(() => {
            return {
                account_id: row.account_id,
                balance: latest.balance,
                entries: latest.entries
            };
        });
    }, [streamData, row.account_id]);
    return (
        <>
            <TableRow>
                <TableCell>
                    <IconButton size="small" onClick={() => setOpen(!open)}>
                        {open ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
                    </IconButton>
                </TableCell>

                <TableCell>{row.account_id}</TableCell>
                <TableCell align="right">{row.name}</TableCell>
                <TableCell align="right">{row.currency}</TableCell>
                <TableCell align="right">{row.tier}</TableCell>
                <TableCell align="right">{row.status}</TableCell>

                <TableCell align="right">
                    <IconButton onClick={() => onOpen(row)}>
                        <SendIcon />
                    </IconButton>
                </TableCell>
            </TableRow>

            <TableRow>
                <TableCell colSpan={7}>
                    <Collapse in={open}>
                        <Box sx={{ m: 2 }}>
                            <Typography variant="h6">History </Typography>
                            <Typography variant="h6">Balance {accountStream.account_id} = {accountStream.balance} {row.currency}</Typography>
                            <Table size="small" aria-label="purchases">
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Refence ID</TableCell>
                                        <TableCell align="right">Status</TableCell>
                                        <TableCell align="right">Request Date</TableCell>
                                        <TableCell align="right">Amount</TableCell>
                                        <TableCell align="right">Type</TableCell>
                                        <TableCell align="right">Processed Date</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {accountStream.entries.map((historyRow) => (
                                        <TableRow key={historyRow.transaction_reference_id}>
                                            <TableCell component="th" scope="row">
                                                {historyRow.transaction_reference_id}
                                            </TableCell>
                                            <TableCell>{historyRow.transaction_status}</TableCell>
                                            <TableCell align="right">{TimeToLocal(historyRow.transaction_created_at)}</TableCell>
                                            <TableCell align="right">
                                                {historyRow.transaction_amount}
                                            </TableCell>
                                            <TableCell align="right">
                                                {historyRow.transaction_history_type}
                                            </TableCell>
                                            <TableCell align="right">
                                                {TimeToLocal(historyRow.transaction_history_created_at)}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </Box>
                    </Collapse>
                </TableCell>
            </TableRow>
        </>
    );
}

Row.propTypes = {
    row: PropTypes.object.isRequired,
    onOpen: PropTypes.func.isRequired,

};

// ================= MAIN =================
export default function CollapsibleTable() {
    const [accountList, setAccountList] = useState([]);
    const [openModal, setOpenModal] = useState(false);
    const [selectedRow, setSelectedRow] = useState(null);
    const [selectedReceiver, setSelectedReceiver] = useState("");
    const [amount, setAmount] = useState("");
    const [alert, setAlert] = useState({
        show: false,
        type: "success",
        message: ""
    });
    const [openSubmitSend, setOpenSubmitSend] = useState(false);

    const handleOpen = (row) => {
        setSelectedRow(row);
        setOpenModal(true);
        setAlert({
            show: false,
            type: "success",
            message: ""
        });
        setOpenSubmitSend(true);
    };

    const handleClose = () => {
        setOpenModal(false);
        setSelectedRow(null);
        setSelectedReceiver("");
        setAmount("");
    };

    const handleSubmit = async () => {
        if (!selectedReceiver || !amount || Number(amount) <= 0) {
            setAlert({
                show: true,
                type: "error",
                message: "Receiver and amount must be filled"
            });
            return;
        }

        const formattedAmount = Number(parseFloat(amount).toFixed(2));

        const body = {
            reference_id: "trx-" + uuidv4(),
            sender_id: selectedRow.account_id,
            receiver_id: selectedReceiver,
            currency: 'IDR',
            amount: formattedAmount
        };
        setOpenSubmitSend(false);
        try {
            const res = await fetchWithRequestID(
                "http://localhost:8081/transactions",
                {
                    method: "POST",
                    body: JSON.stringify(body),
                }
            );


            if (res?.meta?.success) {
                setAlert({
                    show: true,
                    type: "success",
                    message: "Transaction success ✅"
                });
                setTimeout(() => {
                    handleClose();
                }, 1000);
            } else {
                setOpenSubmitSend(true)
                setAlert({
                    show: true,
                    type: "error",
                    message: res?.meta?.message || "Transaction failed"
                });
            }
        } catch (err) {
            setAlert({
                show: true,
                type: "error",
                message: "Server error ❌"
            });
        }
    };

    useEffect(() => {
        const loadData = async () => {
            try {
                const res = await fetchWithRequestID(
                    "http://localhost:8081/accounts",
                    { method: 'GET' }
                );

                const mapped = res.data?.map((item) => ({
                    account_id: item.account_id ?? "",
                    name: item.name ?? "",
                    tier: item.tier ?? "",
                    status: item.status ?? "",
                    currency: item.currency ?? "",
                    history: [],
                }));

                setAccountList(mapped);
            } catch (err) {
                console.error(err);
            }
        };

        loadData();
    }, []);

    // Gak perlu useEffect, gak perlu useState tambahan
    const optionReceiver = useMemo(() => {
        if (!accountList || !selectedRow) return [];

        return accountList.filter(
            (item) => item.account_id !== selectedRow.account_id
        );
    }, [accountList, selectedRow]);

    return (
        <>

            <TableContainer component={Paper}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell />
                            <TableCell>Account ID</TableCell>
                            <TableCell align="right">Name</TableCell>
                            <TableCell align="right">Currency</TableCell>
                            <TableCell align="right">Tier</TableCell>
                            <TableCell align="right">Status</TableCell>
                            <TableCell align="right">Action</TableCell>
                        </TableRow>
                    </TableHead>

                    <TableBody>
                        {accountList.map((row, index) => (
                            <Row key={index} row={row} onOpen={handleOpen} />
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>



            <Modal open={openModal} onClose={handleClose}>
                <Box sx={{ ...style, width: 320 }}>
                    <Typography variant="h6">Transfer</Typography>

                    {selectedRow && (
                        <>
                            <Typography>ID: {selectedRow.account_id}</Typography>
                            <Typography>Name: {selectedRow.name}</Typography>

                            <Box sx={{ mt: 2 }}>
                                <FormControl fullWidth>
                                    <InputLabel>Receiver</InputLabel>
                                    <Select
                                        value={selectedReceiver}
                                        label="Receiver"
                                        onChange={(e) => {
                                            setSelectedReceiver(e.target.value)
                                            setOpenSubmitSend(true)
                                        }}
                                    >
                                        {optionReceiver.map((item, index) => (
                                            <MenuItem key={index} value={item.account_id}>
                                                {item.name}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Box>

                            <Box sx={{ mt: 2 }}>
                                <TextField
                                    fullWidth
                                    label="Amount"
                                    type="number"
                                    value={amount}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        if (/^\d*\.?\d{0,2}$/.test(value)) {
                                            setAmount(value);
                                            setOpenSubmitSend(true)
                                        }
                                    }}
                                />
                            </Box>
                        </>
                    )}

                    {alert.show && (
                        <Box sx={{ mb: 2 }}>
                            <Alert severity={alert.type}>
                                {alert.message}
                            </Alert>
                        </Box>
                    )}
                    <Button
                        variant="contained"
                        sx={{ mt: 2 }}
                        onClick={handleSubmit}
                        disabled={!selectedReceiver || !amount || !openSubmitSend}
                    >
                        Submit
                    </Button>

                    <Button sx={{ mt: 1 }} onClick={handleClose}>
                        Close
                    </Button>
                </Box>
            </Modal>
        </>
    );
}