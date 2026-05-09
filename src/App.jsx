import CollapsibleTable from './component/MainLayout'
import Avatar from '@mui/material/Avatar';
import Stack from '@mui/material/Stack';
import LoginIcon from '@mui/icons-material/Login';
function App() {

  return (
    <>
      <div className='flex flex-col w-dvw h-dvh'>
        {/* header */}
        <div className='flex justify-between items-center h-20 bg-gray-700 px-6 py-4'>
          <Stack direction="row" spacing={2}>
            <Avatar alt="Remy Sharp" src="src/assets/react.svg" />
          </Stack>
          <Stack direction="row" spacing={2}>
            <LoginIcon />
            <label>Login</label>
          </Stack>
        </div>
        {/* main content */}
        <div className='flex h-full'>
          {/* sidebar */}
          <div className='w-64 h-full bg-gray-500 px-6 py-4'>
            <div className='p-2 flex justify-center bg-amber-50 rounded-lg'>
              <label>Menu</label>
            </div>
          </div>
          {/* main layout */}
          <div className='flex-1 h-full px-6 py-4'>
            <label>Table Accounts</label>
            <CollapsibleTable />
          </div>
        </div>
      </div>
    </>
  )
}

export default App
